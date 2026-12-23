"use client";

import React, { useState } from "react";
import { formatEther, formatUnits, parseEther, parseUnits } from "viem";
import { useAccount, useBalance } from "wagmi";
import { ArrowTrendingDownIcon, ArrowTrendingUpIcon, BoltIcon, ScaleIcon } from "@heroicons/react/24/outline";
import { useDeployedContractInfo, useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

const ArbitrageLabCard = () => {
  const { address } = useAccount();
  const [isShocking, setIsShocking] = useState(false);
  const [isArbitraging, setIsArbitraging] = useState(false);

  const { data: dexInfo } = useDeployedContractInfo({ contractName: "DEX" });
  const { data: psmInfo } = useDeployedContractInfo({ contractName: "MyUSDPSM" });

  const { data: dexEthBalance } = useBalance({ address: dexInfo?.address });
  const { data: userEthBalance } = useBalance({ address });

  const { data: dexMyUSDBalance } = useScaffoldReadContract({
    contractName: "MyUSD",
    functionName: "balanceOf",
    args: [dexInfo?.address],
  });

  const { data: userMyUSDBalance } = useScaffoldReadContract({
    contractName: "MyUSD",
    functionName: "balanceOf",
    args: [address],
  });

  const { data: userUSDCBalance } = useScaffoldReadContract({
    contractName: "MockUSDC",
    functionName: "balanceOf",
    args: [address],
  });

  const { data: ethMyUSDPrice } = useScaffoldReadContract({
    contractName: "Oracle",
    functionName: "getETHMyUSDPrice",
  });

  const { data: ethUSDPrice } = useScaffoldReadContract({
    contractName: "Oracle",
    functionName: "getETHUSDPrice",
  });

  const { data: tin } = useScaffoldReadContract({ contractName: "MyUSDPSM", functionName: "tin" });
  const { data: tout } = useScaffoldReadContract({ contractName: "MyUSDPSM", functionName: "tout" });
  const { data: paused } = useScaffoldReadContract({ contractName: "MyUSDPSM", functionName: "paused" });
  const { data: usdcReserves } = useScaffoldReadContract({ contractName: "MyUSDPSM", functionName: "usdcReserves" });
  const { data: availableCeiling } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "availableDebtCeiling",
  });

  const { writeContractAsync: writeDEX } = useScaffoldWriteContract({ contractName: "DEX" });
  const { writeContractAsync: writeMyUSD } = useScaffoldWriteContract({ contractName: "MyUSD" });
  const { writeContractAsync: writeUSDC } = useScaffoldWriteContract({ contractName: "MockUSDC" });
  const { writeContractAsync: writePSM } = useScaffoldWriteContract({ contractName: "MyUSDPSM" });

  const dexEthRes = Number(formatEther(dexEthBalance?.value ?? 0n));
  const dexMyUSDRes = Number(formatEther(dexMyUSDBalance ?? 0n));
  const ethUSD = Number(formatEther(ethUSDPrice ?? 0n));
  const ethMyUSD = Number(formatEther(ethMyUSDPrice ?? 0n));
  const myUSDPrice = ethMyUSD > 0 ? ethUSD / ethMyUSD : 0;

  const tinBps = Number(tin ?? 0n);
  const toutBps = Number(tout ?? 0n);
  const upperBound = 1 + tinBps / 10_000;
  const lowerBound = 1 - toutBps / 10_000;

  // Dynamic shock size (~15% of DEX reserves, fallback to sensible defaults)
  const shockEthNum = dexEthRes > 0 ? Math.max(dexEthRes * 0.15, 0.0001) : 5;
  const shockMyUSDNum = dexMyUSDRes > 0 ? Math.max(dexMyUSDRes * 0.15, 0.1) : 15000;
  const shockEthWei = parseEther(shockEthNum.toFixed(6));
  const shockMyUSDWei = parseEther(shockMyUSDNum.toFixed(2));

  // Arbitrage sizing (~50% of excess imbalance, capped cleanly)
  const isAbovePeg = myUSDPrice > upperBound;
  const isBelowPeg = myUSDPrice > 0 && myUSDPrice < lowerBound;
  const estProfitPct = isAbovePeg
    ? ((myUSDPrice - upperBound) / upperBound) * 100
    : isBelowPeg
      ? ((lowerBound - myUSDPrice) / myUSDPrice) * 100
      : 0;

  // When above peg: mint MyUSD via PSM using USDC, sell MyUSD on DEX for ETH
  const arbUSDCNum = Math.min(
    dexMyUSDRes > 0 ? Math.max(dexMyUSDRes * 0.08, 0.1) : 1000,
    Number(formatUnits(userUSDCBalance ?? 0n, 6)),
    Number(formatEther(availableCeiling ?? 0n)),
  );
  // When below peg: buy MyUSD on DEX using ETH, redeem MyUSD via PSM for USDC
  const maxRedeemableEth =
    ethMyUSD > 0 ? (Number(formatUnits(usdcReserves ?? 0n, 6)) / ethMyUSD) * 0.9 : dexEthRes * 0.08;
  const arbEthNum = Math.min(
    dexEthRes > 0 ? Math.max(dexEthRes * 0.08, 0.0001) : 1,
    Math.max(Number(formatEther(userEthBalance?.value ?? 0n)) - 0.0005, 0),
    maxRedeemableEth,
  );

  const handleShockBuyMyUSD = async () => {
    setIsShocking(true);
    try {
      await writeDEX({
        functionName: "swap",
        args: [shockEthWei],
        value: shockEthWei,
      });
    } catch (error) {
      console.error("DEX buy shock failed:", error);
    } finally {
      setIsShocking(false);
    }
  };

  const handleShockDumpMyUSD = async () => {
    if (!dexInfo?.address) return;
    setIsShocking(true);
    try {
      await writeMyUSD({
        functionName: "approve",
        args: [dexInfo.address, shockMyUSDWei],
      });
      await writeDEX({
        functionName: "swap",
        args: [shockMyUSDWei],
      });
    } catch (error) {
      console.error("DEX dump shock failed:", error);
    } finally {
      setIsShocking(false);
    }
  };

  const handleArbitrageAbovePeg = async () => {
    if (!psmInfo?.address || !dexInfo?.address || arbUSDCNum <= 0) return;
    setIsArbitraging(true);
    try {
      const usdcAmt = parseUnits(arbUSDCNum.toFixed(2), 6);
      const estMyUSDOut = (usdcAmt * BigInt(10_000 - tinBps) * 10n ** 12n) / 10_000n;

      await writeUSDC({
        functionName: "approve",
        args: [psmInfo.address, usdcAmt],
      });
      await writePSM({
        functionName: "sellGem",
        args: [usdcAmt],
      });
      await writeMyUSD({
        functionName: "approve",
        args: [dexInfo.address, estMyUSDOut],
      });
      await writeDEX({
        functionName: "swap",
        args: [estMyUSDOut],
      });
    } catch (error) {
      console.error("Above-peg arbitrage failed:", error);
    } finally {
      setIsArbitraging(false);
    }
  };

  const handleArbitrageBelowPeg = async () => {
    if (!psmInfo?.address || !dexInfo?.address || arbEthNum <= 0) return;
    setIsArbitraging(true);
    try {
      const ethAmt = parseEther(arbEthNum.toFixed(6));
      // Conservative expected MyUSD out (~95% of spot to avoid exceeding balance after AMM slippage)
      const dexEthWei = dexEthBalance?.value ?? 0n;
      const dexMyUSDWei = dexMyUSDBalance ?? 0n;
      const expectedMyUSD =
        dexEthWei > 0n && dexMyUSDWei > 0n ? (ethAmt * dexMyUSDWei) / (dexEthWei + ethAmt) : 0n;
      const redeemNominal = expectedMyUSD / 10n ** 12n;
      if (redeemNominal === 0n) return;

      await writeDEX({
        functionName: "swap",
        args: [ethAmt],
        value: ethAmt,
      });
      await writeMyUSD({
        functionName: "approve",
        args: [psmInfo.address, redeemNominal * 10n ** 12n],
      });
      await writePSM({
        functionName: "buyGem",
        args: [redeemNominal],
      });
    } catch (error) {
      console.error("Below-peg arbitrage failed:", error);
    } finally {
      setIsArbitraging(false);
    }
  };

  const hasEthForShock = (userEthBalance?.value ?? 0n) > shockEthWei;
  const hasMyUSDForShock = (userMyUSDBalance ?? 0n) >= shockMyUSDWei;

  return (
    <div className="card bg-base-100 border border-base-300 shadow-lg">
      <div className="card-body gap-4">
        <div className="flex justify-between items-center">
          <h2 className="card-title text-xl m-0">
            <ScaleIcon className="h-5 w-5" />
            Arbitrage Lab (DEX ↔ PSM)
          </h2>
          <span className="badge badge-outline font-mono text-xs">
            Band: ${lowerBound.toFixed(4)} – ${upperBound.toFixed(4)}
          </span>
        </div>

        {/* DEX Pool Reserves */}
        <div className="bg-base-200 rounded-lg p-3 flex justify-between items-center text-xs">
          <div>
            <span className="opacity-70">DEX ETH Reserve: </span>
            <span className="font-mono font-bold">{dexEthRes.toLocaleString("en-US", { maximumFractionDigits: 4 })}</span>
          </div>
          <div>
            <span className="opacity-70">DEX MyUSD Reserve: </span>
            <span className="font-mono font-bold">
              {dexMyUSDRes.toLocaleString("en-US", { maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Step 1: Market Shock */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase opacity-70">1. Simulate Market Shock (Push DEX Off-Peg)</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              className="btn btn-sm btn-warning btn-outline justify-start"
              disabled={!address || isShocking || !hasEthForShock || dexEthRes === 0}
              onClick={handleShockBuyMyUSD}
            >
              <ArrowTrendingUpIcon className="h-4 w-4 shrink-0" />
              <span className="truncate">Buy MyUSD ({shockEthNum.toFixed(4)} ETH)</span>
            </button>
            <button
              className="btn btn-sm btn-error btn-outline justify-start"
              disabled={!address || isShocking || !hasMyUSDForShock || dexMyUSDRes === 0}
              onClick={handleShockDumpMyUSD}
            >
              <ArrowTrendingDownIcon className="h-4 w-4 shrink-0" />
              <span className="truncate">
                Dump {shockMyUSDNum.toLocaleString("en-US", { maximumFractionDigits: 2 })} MyUSD
              </span>
            </button>
          </div>
          {dexEthRes === 0 && (
            <div className="text-xs text-warning">DEX pool has no liquidity yet on this network.</div>
          )}
          {dexEthRes > 0 && (!hasEthForShock || !hasMyUSDForShock) && (
            <div className="text-xs opacity-70">
              Tip: Use the Faucet / PSM Swap card to get more{" "}
              {!hasMyUSDForShock ? "MyUSD (via sellGem)" : "ETH"} before shocking the pool.
            </div>
          )}
        </div>

        <div className="divider my-0" />

        {/* Step 2: Live Arbitrage Detector */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase opacity-70">2. Live Arbitrage Detector &amp; Restore Peg</div>

          {paused ? (
            <div className="alert alert-warning text-xs py-2.5">
              <span>PSM is paused — arbitrage loop is blocked while the Circuit Breaker is active.</span>
            </div>
          ) : isAbovePeg ? (
            <div className="alert alert-success/20 border border-success/40 flex flex-col items-stretch gap-2 p-3">
              <div className="flex justify-between items-center text-sm">
                <span className="font-bold text-success flex items-center gap-1">
                  <BoltIcon className="h-4 w-4" />
                  Opportunity: MyUSD Above Peg (${myUSDPrice.toFixed(4)})
                </span>
                <span className="badge badge-success badge-sm font-mono">~+{estProfitPct.toFixed(2)}%</span>
              </div>
              <p className="text-xs m-0 opacity-85">
                Route: Approve USDC → Mint MyUSD 1:1 via <b>PSM.sellGem</b> → Sell high on <b>DEX</b> for ETH.
              </p>
              <button
                className="btn btn-sm btn-success w-full"
                disabled={!address || isArbitraging || arbUSDCNum <= 0}
                onClick={handleArbitrageAbovePeg}
              >
                {isArbitraging && <span className="loading loading-spinner loading-xs" />}
                1-Click Arbitrage ({arbUSDCNum.toLocaleString("en-US", { maximumFractionDigits: 2 })} USDC)
              </button>
              {arbUSDCNum <= 0 && (
                <div className="text-xs text-warning">
                  Need MockUSDC balance &amp; available debt ceiling to execute.
                </div>
              )}
            </div>
          ) : isBelowPeg ? (
            <div className="alert alert-success/20 border border-success/40 flex flex-col items-stretch gap-2 p-3">
              <div className="flex justify-between items-center text-sm">
                <span className="font-bold text-success flex items-center gap-1">
                  <BoltIcon className="h-4 w-4" />
                  Opportunity: MyUSD Below Peg (${myUSDPrice.toFixed(4)})
                </span>
                <span className="badge badge-success badge-sm font-mono">~+{estProfitPct.toFixed(2)}%</span>
              </div>
              <p className="text-xs m-0 opacity-85">
                Route: Buy cheap MyUSD on <b>DEX</b> with ETH → Redeem 1:1 USDC via <b>PSM.buyGem</b>.
              </p>
              <button
                className="btn btn-sm btn-success w-full"
                disabled={!address || isArbitraging || arbEthNum <= 0}
                onClick={handleArbitrageBelowPeg}
              >
                {isArbitraging && <span className="loading loading-spinner loading-xs" />}
                1-Click Arbitrage ({arbEthNum.toFixed(4)} ETH)
              </button>
              {arbEthNum <= 0 && (
                <div className="text-xs text-warning">Need ETH balance &amp; PSM USDC reserves to execute.</div>
              )}
            </div>
          ) : (
            <div className="bg-base-200 rounded-lg p-4 text-center text-sm">
              <span className="badge badge-success mb-1">Peg Stable</span>
              <p className="text-xs opacity-75 m-0">
                DEX price (${myUSDPrice.toFixed(4)}) is inside the no-arbitrage band (${lowerBound.toFixed(4)} – $
                {upperBound.toFixed(4)}). Shock the pool above to create an arbitrage opportunity.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ArbitrageLabCard;
