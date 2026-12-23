import { network } from "hardhat";
import { expect } from "chai";
import type {
  MyUSD,
  DEX,
  MyUSDEngine,
  Oracle,
  MyUSDStaking,
  RateController,
  MockUSDC,
  MyUSDPSM,
} from "../types/ethers-contracts/index.js";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/types";
import { fetchPriceFromUniswap } from "../scripts/fetchPriceFromUniswap.js";

describe("🏦 Peg Stability Module (PSM) & Arbitrage", function () {
  let ethers: Awaited<ReturnType<typeof network.create>>["ethers"];

  let myUSDToken: MyUSD;
  let dex: DEX;
  let myUSDEngine: MyUSDEngine;
  let oracle: Oracle;
  let staking: MyUSDStaking;
  let rateController: RateController;
  let mockUSDC: MockUSDC;
  let psm: MyUSDPSM;

  let owner: HardhatEthersSigner;
  let user1: HardhatEthersSigner;
  let arb: HardhatEthersSigner;

  const DECIMAL_SCALE = 10n ** 12n;
  const INITIAL_TIN = 10n; // 0.10%
  const INITIAL_TOUT = 10n; // 0.10%
  let DEBT_CEILING: bigint;
  let ethPrice: bigint;

  beforeEach(async function () {
    ({ ethers } = await network.create());
    DEBT_CEILING = ethers.parseEther("1000000"); // 1,000,000 MyUSD
    [owner, user1, arb] = await ethers.getSigners();

    const deployerNonce = await ethers.provider.getTransactionCount(owner.address);
    const futureStakingAddress = ethers.getCreateAddress({ from: owner.address, nonce: deployerNonce + 4 });
    const futureEngineAddress = ethers.getCreateAddress({ from: owner.address, nonce: deployerNonce + 5 });

    const RateControllerFactory = await ethers.getContractFactory("RateController");
    rateController = (await RateControllerFactory.deploy(
      futureEngineAddress,
      futureStakingAddress,
    )) as unknown as RateController;

    const MyUSDFactory = await ethers.getContractFactory("MyUSD");
    myUSDToken = (await MyUSDFactory.deploy(futureEngineAddress, futureStakingAddress)) as unknown as MyUSD;

    const DEXFactory = await ethers.getContractFactory("DEX");
    dex = (await DEXFactory.deploy(await myUSDToken.getAddress())) as unknown as DEX;

    ethPrice = await fetchPriceFromUniswap();

    const OracleFactory = await ethers.getContractFactory("Oracle");
    oracle = (await OracleFactory.deploy(await dex.getAddress(), ethPrice)) as unknown as Oracle;

    const MyUSDStakingFactory = await ethers.getContractFactory("MyUSDStaking");
    staking = (await MyUSDStakingFactory.deploy(
      await myUSDToken.getAddress(),
      futureEngineAddress,
      await rateController.getAddress(),
    )) as unknown as MyUSDStaking;

    const MyUSDEngineFactory = await ethers.getContractFactory("MyUSDEngine");
    myUSDEngine = (await MyUSDEngineFactory.deploy(
      await oracle.getAddress(),
      await myUSDToken.getAddress(),
      await staking.getAddress(),
      await rateController.getAddress(),
    )) as unknown as MyUSDEngine;

    const MockUSDCFactory = await ethers.getContractFactory("MockUSDC");
    mockUSDC = (await MockUSDCFactory.deploy()) as unknown as MockUSDC;

    const PSMFactory = await ethers.getContractFactory("MyUSDPSM");
    psm = (await PSMFactory.deploy(
      await mockUSDC.getAddress(),
      await myUSDToken.getAddress(),
      INITIAL_TIN,
      INITIAL_TOUT,
      DEBT_CEILING,
    )) as unknown as MyUSDPSM;

    await myUSDToken.setPSMContract(await psm.getAddress());

    // Seed DEX with 100 ETH + equivalent MyUSD (matches local deploy depth)
    const ethDEXAmount = ethers.parseEther("100");
    const myUSDAmount = ethPrice * 100n;
    await myUSDEngine.addCollateral({ value: ethers.parseEther("500") });
    await myUSDEngine.mintMyUSD(myUSDAmount);
    await myUSDToken.approve(await dex.getAddress(), myUSDAmount);
    await dex.init(myUSDAmount, { value: ethDEXAmount });
  });

  describe("MockUSDC", function () {
    it("Should use 6 decimals", async function () {
      expect(await mockUSDC.decimals()).to.equal(6);
    });

    it("Should allow faucet up to MAX_FAUCET_AMOUNT and emit FaucetMinted", async function () {
      const amount = 10_000n * 10n ** 6n;
      await expect(mockUSDC.connect(user1).faucet(amount))
        .to.emit(mockUSDC, "FaucetMinted")
        .withArgs(user1.address, amount);
      expect(await mockUSDC.balanceOf(user1.address)).to.equal(amount);
    });

    it("Should revert faucet on zero or above MAX_FAUCET_AMOUNT", async function () {
      await expect(mockUSDC.connect(user1).faucet(0)).to.be.revertedWithCustomError(mockUSDC, "MockUSDC__InvalidAmount");
      const tooMuch = (await mockUSDC.MAX_FAUCET_AMOUNT()) + 1n;
      await expect(mockUSDC.connect(user1).faucet(tooMuch)).to.be.revertedWithCustomError(
        mockUSDC,
        "MockUSDC__FaucetLimitExceeded",
      );
    });

    it("Should restrict mint to owner", async function () {
      const amount = 1_000n * 10n ** 6n;
      await mockUSDC.mint(user1.address, amount);
      expect(await mockUSDC.balanceOf(user1.address)).to.equal(amount);
      await expect(mockUSDC.connect(user1).mint(user1.address, amount)).to.be.revertedWithCustomError(
        mockUSDC,
        "OwnableUnauthorizedAccount",
      );
    });
  });

  describe("PSM Deployment & Authorization", function () {
    it("Should deploy with correct initial configuration", async function () {
      expect(await psm.tin()).to.equal(INITIAL_TIN);
      expect(await psm.tout()).to.equal(INITIAL_TOUT);
      expect(await psm.debtCeiling()).to.equal(DEBT_CEILING);
      expect(await psm.paused()).to.equal(false);
      expect(await psm.publicDemoMode()).to.equal(false);
      expect(await psm.usdcReserves()).to.equal(0n);
      expect(await psm.totalMintedViaPSM()).to.equal(0n);
      expect(await myUSDToken.psmContract()).to.equal(await psm.getAddress());
    });

    it("Should revert deployment on zero address or excessive fees", async function () {
      const PSMFactory = await ethers.getContractFactory("MyUSDPSM");
      await expect(
        PSMFactory.deploy(ethers.ZeroAddress, await myUSDToken.getAddress(), 10n, 10n, DEBT_CEILING),
      ).to.be.revertedWithCustomError(psm, "PSM__InvalidAddress");
      await expect(
        PSMFactory.deploy(await mockUSDC.getAddress(), ethers.ZeroAddress, 10n, 10n, DEBT_CEILING),
      ).to.be.revertedWithCustomError(psm, "PSM__InvalidAddress");
      await expect(
        PSMFactory.deploy(await mockUSDC.getAddress(), await myUSDToken.getAddress(), 501n, 10n, DEBT_CEILING),
      ).to.be.revertedWithCustomError(psm, "PSM__InvalidFee");
      await expect(
        PSMFactory.deploy(await mockUSDC.getAddress(), await myUSDToken.getAddress(), 10n, 501n, DEBT_CEILING),
      ).to.be.revertedWithCustomError(psm, "PSM__InvalidFee");
    });
  });

  describe("sellGem (USDC -> MyUSD)", function () {
    it("Should swap USDC to MyUSD 1:1 minus tin fee and maintain exact 1:1 backing", async function () {
      const usdcIn = 10_000n * 10n ** 6n; // 10,000 USDC
      await mockUSDC.connect(user1).faucet(usdcIn);
      await mockUSDC.connect(user1).approve(await psm.getAddress(), usdcIn);

      const [expectedMyUSDOut, expectedFee] = await psm.previewSellGem(usdcIn);
      expect(expectedFee).to.equal(10n * 10n ** 6n); // 0.10% = 10 USDC
      expect(expectedMyUSDOut).to.equal(9_990n * 10n ** 18n);

      await expect(psm.connect(user1).sellGem(usdcIn))
        .to.emit(psm, "GemSold")
        .withArgs(user1.address, usdcIn, expectedMyUSDOut, expectedFee);

      expect(await myUSDToken.balanceOf(user1.address)).to.equal(expectedMyUSDOut);
      expect(await psm.accumulatedFeesUSDC()).to.equal(expectedFee);
      expect(await psm.usdcReserves()).to.equal(usdcIn - expectedFee);
      expect(await psm.totalMintedViaPSM()).to.equal(expectedMyUSDOut);
      // Exact 1:1 backing invariant
      expect(await psm.usdcReserves()).to.equal((await psm.totalMintedViaPSM()) / DECIMAL_SCALE);
    });

    it("Should revert on zero amount or when debt ceiling is exceeded", async function () {
      await expect(psm.connect(user1).sellGem(0)).to.be.revertedWithCustomError(psm, "PSM__InvalidAmount");

      await psm.setDebtCeiling(ethers.parseEther("5000"));
      const usdcIn = 10_000n * 10n ** 6n;
      await mockUSDC.connect(user1).faucet(usdcIn);
      await mockUSDC.connect(user1).approve(await psm.getAddress(), usdcIn);

      await expect(psm.connect(user1).sellGem(usdcIn)).to.be.revertedWithCustomError(psm, "PSM__DebtCeilingExceeded");
    });
  });

  describe("buyGem (MyUSD -> USDC)", function () {
    beforeEach(async function () {
      // Seed PSM with 100,000 USDC
      const seed = 100_000n * 10n ** 6n;
      await mockUSDC.mint(owner.address, seed);
      await mockUSDC.approve(await psm.getAddress(), seed);
      await psm.sellGem(seed);
    });

    it("Should burn MyUSD and return USDC 1:1 minus tout fee", async function () {
      const usdcIn = 10_000n * 10n ** 6n;
      await mockUSDC.connect(user1).faucet(usdcIn);
      await mockUSDC.connect(user1).approve(await psm.getAddress(), usdcIn);
      await psm.connect(user1).sellGem(usdcIn);

      const redeemNominal = 5_000n * 10n ** 6n;
      const [myUSDReq, expectedUSDCOut, expectedFee] = await psm.previewBuyGem(redeemNominal);
      expect(myUSDReq).to.equal(5_000n * 10n ** 18n);
      expect(expectedFee).to.equal(5n * 10n ** 6n); // 0.10% = 5 USDC
      expect(expectedUSDCOut).to.equal(4_995n * 10n ** 6n);

      const reservesBefore = await psm.usdcReserves();
      const mintedBefore = await psm.totalMintedViaPSM();

      await myUSDToken.connect(user1).approve(await psm.getAddress(), myUSDReq);
      await expect(psm.connect(user1).buyGem(redeemNominal))
        .to.emit(psm, "GemBought")
        .withArgs(user1.address, myUSDReq, expectedUSDCOut, expectedFee);

      expect(await mockUSDC.balanceOf(user1.address)).to.equal(expectedUSDCOut);
      expect(await psm.usdcReserves()).to.equal(reservesBefore - redeemNominal);
      expect(await psm.totalMintedViaPSM()).to.equal(mintedBefore - myUSDReq);
      expect(await psm.usdcReserves()).to.equal((await psm.totalMintedViaPSM()) / DECIMAL_SCALE);
    });

    it("Should allow cross-module redemption (mint from MyUSDEngine, redeem via PSM)", async function () {
      await myUSDEngine.connect(user1).addCollateral({ value: ethers.parseEther("5") });
      const mintAmount = ethers.parseEther("1000");
      await myUSDEngine.connect(user1).mintMyUSD(mintAmount);

      const redeemNominal = 1_000n * 10n ** 6n;
      const [, expectedUSDCOut] = await psm.previewBuyGem(redeemNominal);

      await myUSDToken.connect(user1).approve(await psm.getAddress(), mintAmount);
      await psm.connect(user1).buyGem(redeemNominal);

      expect(await myUSDToken.balanceOf(user1.address)).to.equal(0n);
      expect(await mockUSDC.balanceOf(user1.address)).to.equal(expectedUSDCOut);
    });

    it("Should revert on insufficient reserves, balance, or allowance", async function () {
      await expect(psm.connect(user1).buyGem(500_000n * 10n ** 6n)).to.be.revertedWithCustomError(
        psm,
        "PSM__InsufficientUSDCReserves",
      );

      await expect(psm.connect(user1).buyGem(1_000n * 10n ** 6n)).to.be.revertedWithCustomError(
        psm,
        "PSM__InsufficientMyUSDBalance",
      );

      await myUSDEngine.connect(user1).addCollateral({ value: ethers.parseEther("5") });
      await myUSDEngine.connect(user1).mintMyUSD(ethers.parseEther("1000"));
      await expect(psm.connect(user1).buyGem(1_000n * 10n ** 6n)).to.be.revertedWithCustomError(
        psm,
        "PSM__InsufficientMyUSDAllowance",
      );
    });
  });

  describe("Circuit Breaker & Governance", function () {
    it("Should pause and unpause swaps cleanly", async function () {
      const usdcIn = 1_000n * 10n ** 6n;
      await mockUSDC.connect(user1).faucet(usdcIn);
      await mockUSDC.connect(user1).approve(await psm.getAddress(), usdcIn);

      await expect(psm.pause("SVB Crisis: USDC Depeg Protection"))
        .to.emit(psm, "Paused")
        .withArgs(owner.address, "SVB Crisis: USDC Depeg Protection");
      expect(await psm.paused()).to.equal(true);
      expect(await psm.pauseReason()).to.equal("SVB Crisis: USDC Depeg Protection");

      await expect(psm.connect(user1).sellGem(usdcIn)).to.be.revertedWithCustomError(psm, "PSM__Paused");
      await expect(psm.connect(user1).buyGem(usdcIn)).to.be.revertedWithCustomError(psm, "PSM__Paused");

      await expect(psm.unpause()).to.emit(psm, "Unpaused").withArgs(owner.address);
      expect(await psm.paused()).to.equal(false);
      await psm.connect(user1).sellGem(usdcIn);
      expect(await myUSDToken.balanceOf(user1.address)).to.be.gt(0n);
    });

    it("Should enforce access control based on publicDemoMode and keep owner-only treasury functions", async function () {
      // Strictly owner-only by default
      await expect(psm.connect(user1).setFees(50n, 50n)).to.be.revertedWithCustomError(psm, "PSM__NotAuthorized");
      await expect(psm.connect(user1).setDebtCeiling(0n)).to.be.revertedWithCustomError(psm, "PSM__NotAuthorized");
      await expect(psm.connect(user1).pause("test")).to.be.revertedWithCustomError(psm, "PSM__NotAuthorized");

      // Enable public demo governance
      await expect(psm.setPublicDemoMode(true)).to.emit(psm, "PublicDemoModeUpdated").withArgs(true);

      await expect(psm.connect(user1).setFees(200n, 10n)).to.emit(psm, "FeesUpdated").withArgs(200n, 10n);
      await expect(psm.connect(user1).setDebtCeiling(ethers.parseEther("500000")))
        .to.emit(psm, "DebtCeilingUpdated")
        .withArgs(DEBT_CEILING, ethers.parseEther("500000"));
      await psm.connect(user1).pause("demo pause");
      await psm.connect(user1).unpause();

      // Owner-only functions stay protected even when publicDemoMode == true
      await expect(psm.connect(user1).setPublicDemoMode(false)).to.be.revertedWithCustomError(
        psm,
        "OwnableUnauthorizedAccount",
      );
      await expect(psm.connect(user1).withdrawFees(user1.address)).to.be.revertedWithCustomError(
        psm,
        "OwnableUnauthorizedAccount",
      );
    });

    it("Should withdraw accumulated fees without reducing backing reserves", async function () {
      const usdcIn = 10_000n * 10n ** 6n;
      await mockUSDC.connect(user1).faucet(usdcIn);
      await mockUSDC.connect(user1).approve(await psm.getAddress(), usdcIn);
      await psm.connect(user1).sellGem(usdcIn);

      const reservesBefore = await psm.usdcReserves();
      const fees = await psm.accumulatedFeesUSDC();
      expect(fees).to.equal(10n * 10n ** 6n);

      await expect(psm.withdrawFees(owner.address))
        .to.emit(psm, "FeesWithdrawn")
        .withArgs(owner.address, fees);

      expect(await psm.accumulatedFeesUSDC()).to.equal(0n);
      expect(await psm.usdcReserves()).to.equal(reservesBefore);
      expect(await mockUSDC.balanceOf(owner.address)).to.equal(fees);
    });
  });

  describe("End-to-End DEX <-> PSM Arbitrage", function () {
    const getDexMyUSDPrice = async (): Promise<number> => {
      const ethMyUSD = await oracle.getETHMyUSDPrice();
      return Number(ethPrice) / Number(ethMyUSD);
    };

    beforeEach(async function () {
      // Seed PSM with 200,000 USDC
      const seed = 200_000n * 10n ** 6n;
      await mockUSDC.mint(owner.address, seed);
      await mockUSDC.approve(await psm.getAddress(), seed);
      await psm.sellGem(seed);
    });

    it("Should restore peg and profit when MyUSD trades ABOVE $1 on DEX", async function () {
      // Market shock: user1 buys MyUSD on DEX with 10 ETH, pushing MyUSD price > $1.05
      const shockEth = ethers.parseEther("10");
      await dex.connect(user1).swap(shockEth, { value: shockEth });

      const shockedPrice = await getDexMyUSDPrice();
      expect(shockedPrice).to.be.gt(1.05);

      // Arbitrageur mints MyUSD via PSM (1:1 USDC) and sells high on DEX for ETH
      const arbUSDC = 10_000n * 10n ** 6n;
      await mockUSDC.connect(arb).faucet(arbUSDC);
      await mockUSDC.connect(arb).approve(await psm.getAddress(), arbUSDC);

      const ethBefore = await ethers.provider.getBalance(arb.address);
      const tx1 = await psm.connect(arb).sellGem(arbUSDC);
      const r1 = await tx1.wait();
      const myUSDReceived = await myUSDToken.balanceOf(arb.address);

      const tx2 = await myUSDToken.connect(arb).approve(await dex.getAddress(), myUSDReceived);
      const r2 = await tx2.wait();
      const tx3 = await dex.connect(arb).swap(myUSDReceived);
      const r3 = await tx3.wait();

      const gasUsed =
        (r1?.gasUsed ?? 0n) * (r1?.gasPrice ?? 0n) +
        (r2?.gasUsed ?? 0n) * (r2?.gasPrice ?? 0n) +
        (r3?.gasUsed ?? 0n) * (r3?.gasPrice ?? 0n);

      const ethAfter = await ethers.provider.getBalance(arb.address);
      const netEthGained = ethAfter + gasUsed - ethBefore;
      const usdValueGained = (Number(netEthGained) / 1e18) * (Number(ethPrice) / 1e18);

      // Arbitrageur receives ETH worth more than 10,000 USDC spent
      expect(usdValueGained).to.be.gt(10_000);

      // DEX price moved closer to $1 peg
      const restoredPrice = await getDexMyUSDPrice();
      expect(restoredPrice).to.be.lt(shockedPrice);
      expect(Math.abs(restoredPrice - 1)).to.be.lt(Math.abs(shockedPrice - 1));
    });

    it("Should restore peg and profit when MyUSD trades BELOW $1 on DEX", async function () {
      // Market shock: user1 dumps MyUSD on DEX, pushing MyUSD price < $0.95
      const shockUSDC = 40_000n * 10n ** 6n;
      await mockUSDC.connect(user1).faucet(shockUSDC);
      await mockUSDC.connect(user1).approve(await psm.getAddress(), shockUSDC);
      await psm.connect(user1).sellGem(shockUSDC);
      const dumpMyUSD = await myUSDToken.balanceOf(user1.address);
      await myUSDToken.connect(user1).approve(await dex.getAddress(), dumpMyUSD);
      await dex.connect(user1).swap(dumpMyUSD);

      const shockedPrice = await getDexMyUSDPrice();
      expect(shockedPrice).to.be.lt(0.95);

      // Arbitrageur buys cheap MyUSD on DEX with ETH and redeems 1:1 USDC via PSM
      const arbEth = ethers.parseEther("3");
      await dex.connect(arb).swap(arbEth, { value: arbEth });
      const cheapMyUSD = await myUSDToken.balanceOf(arb.address);
      const redeemNominal = cheapMyUSD / DECIMAL_SCALE;

      await myUSDToken.connect(arb).approve(await psm.getAddress(), redeemNominal * DECIMAL_SCALE);
      await psm.connect(arb).buyGem(redeemNominal);

      const usdcGained = Number(await mockUSDC.balanceOf(arb.address)) / 1e6;
      const ethCostUSD = (Number(arbEth) / 1e18) * (Number(ethPrice) / 1e18);

      // Arbitrageur receives more USDC than the USD value of ETH spent
      expect(usdcGained).to.be.gt(ethCostUSD);

      // DEX price moved closer to $1 peg
      const restoredPrice = await getDexMyUSDPrice();
      expect(restoredPrice).to.be.gt(shockedPrice);
      expect(Math.abs(restoredPrice - 1)).to.be.lt(Math.abs(shockedPrice - 1));
    });
  });
});
