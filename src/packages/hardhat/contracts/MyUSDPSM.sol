// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./MyUSD.sol";

error PSM__InvalidAddress();
error PSM__InvalidAmount();
error PSM__InvalidFee();
error PSM__Paused();
error PSM__NotAuthorized();
error PSM__DebtCeilingExceeded();
error PSM__InsufficientUSDCReserves();
error PSM__InsufficientMyUSDBalance();
error PSM__InsufficientMyUSDAllowance();
error PSM__InsufficientFees();

/**
 * @title MyUSDPSM
 * @notice MakerDAO-inspired Peg Stability Module allowing 1:1 swaps between 6-decimal USDC and 18-decimal MyUSD
 *         with configurable fees (tin/tout), debt ceiling, and emergency circuit breaker.
 */
contract MyUSDPSM is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant DECIMAL_SCALE = 1e12; // 6-decimal USDC <-> 18-decimal MyUSD
    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant MAX_FEE_BPS = 500; // 5.00% max fee

    IERC20 public immutable usdc;
    MyUSD public immutable myUSD;

    uint256 public tin; // Fee in bps when selling USDC into PSM (USDC -> MyUSD)
    uint256 public tout; // Fee in bps when buying USDC from PSM (MyUSD -> USDC)
    uint256 public debtCeiling; // Max net MyUSD mintable via PSM (18 decimals)
    uint256 public totalMintedViaPSM; // Net MyUSD currently minted via PSM (18 decimals)
    uint256 public accumulatedFeesUSDC; // Protocol fees collected in USDC (6 decimals)

    bool public paused;
    string public pauseReason;
    bool public publicDemoMode;

    event GemSold(address indexed user, uint256 usdcIn, uint256 myUSDOut, uint256 feeUSDC);
    event GemBought(address indexed user, uint256 myUSDIn, uint256 usdcOut, uint256 feeUSDC);
    event FeesUpdated(uint256 tin, uint256 tout);
    event DebtCeilingUpdated(uint256 oldCeiling, uint256 newCeiling);
    event Paused(address indexed account, string reason);
    event Unpaused(address indexed account);
    event FeesWithdrawn(address indexed to, uint256 amountUSDC);
    event PublicDemoModeUpdated(bool enabled);

    modifier whenNotPaused() {
        if (paused) revert PSM__Paused();
        _;
    }

    modifier onlyAdmin() {
        if (msg.sender != owner() && !publicDemoMode) revert PSM__NotAuthorized();
        _;
    }

    constructor(
        address _usdc,
        address _myUSD,
        uint256 _tin,
        uint256 _tout,
        uint256 _debtCeiling
    ) Ownable(msg.sender) {
        if (_usdc == address(0) || _myUSD == address(0)) revert PSM__InvalidAddress();
        if (_tin > MAX_FEE_BPS || _tout > MAX_FEE_BPS) revert PSM__InvalidFee();

        usdc = IERC20(_usdc);
        myUSD = MyUSD(_myUSD);
        tin = _tin;
        tout = _tout;
        debtCeiling = _debtCeiling;
    }

    // ==================== VIEW HELPERS ====================

    /**
     * @notice Backing USDC reserves excluding protocol fees
     */
    function usdcReserves() public view returns (uint256) {
        uint256 bal = usdc.balanceOf(address(this));
        return bal > accumulatedFeesUSDC ? bal - accumulatedFeesUSDC : 0;
    }

    /**
     * @notice Remaining MyUSD minting capacity under the debt ceiling
     */
    function availableDebtCeiling() public view returns (uint256) {
        return debtCeiling > totalMintedViaPSM ? debtCeiling - totalMintedViaPSM : 0;
    }

    /**
     * @notice Current debt ceiling utilization in basis points (0 - 10000+)
     */
    function utilizationBps() public view returns (uint256) {
        if (debtCeiling == 0) return 0;
        return (totalMintedViaPSM * BPS_DENOMINATOR) / debtCeiling;
    }

    /**
     * @notice Preview selling USDC (6 decimals) for MyUSD (18 decimals)
     */
    function previewSellGem(uint256 usdcAmount) public view returns (uint256 myUSDOut, uint256 feeUSDC) {
        feeUSDC = (usdcAmount * tin) / BPS_DENOMINATOR;
        myUSDOut = (usdcAmount - feeUSDC) * DECIMAL_SCALE;
    }

    /**
     * @notice Preview buying USDC (6 decimals) by burning MyUSD (18 decimals)
     */
    function previewBuyGem(
        uint256 usdcAmount
    ) public view returns (uint256 myUSDRequired, uint256 usdcOut, uint256 feeUSDC) {
        feeUSDC = (usdcAmount * tout) / BPS_DENOMINATOR;
        usdcOut = usdcAmount - feeUSDC;
        myUSDRequired = usdcAmount * DECIMAL_SCALE;
    }

    // ==================== CORE PSM SWAPS ====================

    /**
     * @notice Deposit USDC (6 decimals) and mint MyUSD (18 decimals) 1:1 minus tin fee
     */
    function sellGem(uint256 usdcAmount) external nonReentrant whenNotPaused returns (uint256 myUSDOut) {
        if (usdcAmount == 0) revert PSM__InvalidAmount();

        uint256 feeUSDC;
        (myUSDOut, feeUSDC) = previewSellGem(usdcAmount);
        if (myUSDOut == 0) revert PSM__InvalidAmount();

        if (totalMintedViaPSM + myUSDOut > debtCeiling) revert PSM__DebtCeilingExceeded();

        usdc.safeTransferFrom(msg.sender, address(this), usdcAmount);
        accumulatedFeesUSDC += feeUSDC;
        totalMintedViaPSM += myUSDOut;

        myUSD.mintTo(msg.sender, myUSDOut);
        emit GemSold(msg.sender, usdcAmount, myUSDOut, feeUSDC);
    }

    /**
     * @notice Burn MyUSD (18 decimals) and withdraw USDC (6 decimals) 1:1 minus tout fee
     */
    function buyGem(uint256 usdcAmount) external nonReentrant whenNotPaused returns (uint256 usdcOut) {
        if (usdcAmount == 0) revert PSM__InvalidAmount();

        uint256 myUSDRequired;
        uint256 feeUSDC;
        (myUSDRequired, usdcOut, feeUSDC) = previewBuyGem(usdcAmount);
        if (usdcOut == 0) revert PSM__InvalidAmount();

        if (usdcReserves() < usdcAmount) revert PSM__InsufficientUSDCReserves();
        if (myUSD.balanceOf(msg.sender) < myUSDRequired) revert PSM__InsufficientMyUSDBalance();
        if (myUSD.allowance(msg.sender, address(this)) < myUSDRequired) revert PSM__InsufficientMyUSDAllowance();

        totalMintedViaPSM = totalMintedViaPSM >= myUSDRequired ? totalMintedViaPSM - myUSDRequired : 0;
        accumulatedFeesUSDC += feeUSDC;

        myUSD.burnFrom(msg.sender, myUSDRequired);
        usdc.safeTransfer(msg.sender, usdcOut);

        emit GemBought(msg.sender, myUSDRequired, usdcOut, feeUSDC);
    }

    // ==================== GOVERNANCE & CIRCUIT BREAKER ====================

    function setFees(uint256 newTin, uint256 newTout) external onlyAdmin {
        if (newTin > MAX_FEE_BPS || newTout > MAX_FEE_BPS) revert PSM__InvalidFee();
        tin = newTin;
        tout = newTout;
        emit FeesUpdated(newTin, newTout);
    }

    function setDebtCeiling(uint256 newCeiling) external onlyAdmin {
        uint256 oldCeiling = debtCeiling;
        debtCeiling = newCeiling;
        emit DebtCeilingUpdated(oldCeiling, newCeiling);
    }

    function pause(string calldata reason) external onlyAdmin {
        paused = true;
        pauseReason = reason;
        emit Paused(msg.sender, reason);
    }

    function unpause() external onlyAdmin {
        paused = false;
        pauseReason = "";
        emit Unpaused(msg.sender);
    }

    function withdrawFees(address to) external onlyOwner nonReentrant {
        if (to == address(0)) revert PSM__InvalidAddress();
        uint256 amount = accumulatedFeesUSDC;
        if (amount == 0) revert PSM__InsufficientFees();

        accumulatedFeesUSDC = 0;
        usdc.safeTransfer(to, amount);
        emit FeesWithdrawn(to, amount);
    }

    function setPublicDemoMode(bool enabled) external onlyOwner {
        publicDemoMode = enabled;
        emit PublicDemoModeUpdated(enabled);
    }
}
