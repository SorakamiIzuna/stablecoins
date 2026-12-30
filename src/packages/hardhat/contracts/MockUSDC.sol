// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

error MockUSDC__InvalidAmount();
error MockUSDC__FaucetLimitExceeded();

/**
 * @title MockUSDC
 * @notice Mock 6-decimal USDC token for demonstrating the MyUSD Peg Stability Module (PSM)
 */
contract MockUSDC is ERC20, Ownable {
    uint256 public constant MAX_FAUCET_AMOUNT = 100_000 * 1e6;

    event FaucetMinted(address indexed to, uint256 amount);

    constructor() ERC20("USD Coin (Mock)", "USDC") Ownable(msg.sender) {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    /**
     * @notice Public faucet for demo users (up to 100,000 USDC per call)
     */
    function faucet(uint256 amount) external {
        if (amount == 0) revert MockUSDC__InvalidAmount();
        if (amount > MAX_FAUCET_AMOUNT) revert MockUSDC__FaucetLimitExceeded();
        _mint(msg.sender, amount);
        emit FaucetMinted(msg.sender, amount);
    }

    /**
     * @notice Owner-only mint used for initial protocol seeding
     */
    function mint(address to, uint256 amount) external onlyOwner {
        if (amount == 0) revert MockUSDC__InvalidAmount();
        _mint(to, amount);
    }
}
