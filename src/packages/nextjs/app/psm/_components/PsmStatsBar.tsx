"use client";

import React from "react";
import { formatEther, formatUnits } from "viem";
import { ExclamationTriangleIcon, ShieldCheckIcon } from "@heroicons/react/24/outline";
import { useScaffoldReadContract } from "~~/hooks/scaffold-eth";

const formatUSD = (value: number, maxDecimals = 2): string => {
  if (!Number.isFinite(value)) return "0.00";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: Math.min(2, maxDecimals),
    maximumFractionDigits: maxDecimals,
  });
};

const PsmStatsBar = () => {
  const { data: ethMyUSDPrice } = useScaffoldReadContract({
    contractName: "Oracle",
    functionName: "getETHMyUSDPrice",
  });

  const { data: ethUSDPrice } = useScaffoldReadContract({
    contractName: "Oracle",
    functionName: "getETHUSDPrice",
  });

  const { data: usdcReserves } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "usdcReserves",
  });

  const { data: accumulatedFees } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "accumulatedFeesUSDC",
  });

  const { data: totalMintedViaPSM } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "totalMintedViaPSM",
  });

  const { data: debtCeiling } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "debtCeiling",
  });

  const { data: utilizationBps } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "utilizationBps",
  });

  const { data: tin } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "tin",
  });

  const { data: tout } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "tout",
  });

  const { data: paused } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "paused",
  });

  const { data: pauseReason } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "pauseReason",
  });

  const ethUSD = Number(formatEther(ethUSDPrice ?? 0n));
  const ethMyUSD = Number(formatEther(ethMyUSDPrice ?? 0n));
  const myUSDPrice = ethMyUSD > 0 ? ethUSD / ethMyUSD : 0;
  const deviationPct = myUSDPrice > 0 ? (myUSDPrice - 1) * 100 : 0;
  const deviationBps = Math.round(deviationPct * 100);

  const tinBps = Number(tin ?? 0n);
  const toutBps = Number(tout ?? 0n);
  const isAboveBand = myUSDPrice > 0 && deviationBps > tinBps;
  const isBelowBand = myUSDPrice > 0 && deviationBps < -toutBps;

  const reservesNum = Number(formatUnits(usdcReserves ?? 0n, 6));
  const feesNum = Number(formatUnits(accumulatedFees ?? 0n, 6));
  const mintedNum = Number(formatEther(totalMintedViaPSM ?? 0n));
  const ceilingNum = Number(formatEther(debtCeiling ?? 0n));
  const utilPct = Number(utilizationBps ?? 0n) / 100;
  const progressClass = utilPct >= 90 ? "progress-error" : utilPct >= 70 ? "progress-warning" : "progress-primary";

  return (
    <div className="flex flex-col gap-4">
      {paused && (
        <div role="alert" className="alert alert-error shadow-md">
          <ExclamationTriangleIcon className="h-6 w-6 shrink-0" />
          <div>
            <h3 className="font-bold">Circuit Breaker Triggered — PSM Swaps Paused</h3>
            <div className="text-sm">
              Reason: <span className="font-semibold">{pauseReason || "Emergency pause activated"}</span>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: DEX MyUSD Price */}
        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body p-4 gap-1">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold uppercase opacity-70">DEX MyUSD Price</span>
              {myUSDPrice === 0 ? (
                <span className="badge badge-ghost badge-xs">Loading</span>
              ) : isAboveBand ? (
                <span className="badge badge-warning badge-xs">Above Peg</span>
              ) : isBelowBand ? (
                <span className="badge badge-error badge-xs">Below Peg</span>
              ) : (
                <span className="badge badge-success badge-xs">On Peg</span>
              )}
            </div>
            <div className="text-2xl font-bold font-mono">
              {myUSDPrice > 0 ? `$${myUSDPrice.toFixed(4)}` : "..."}
            </div>
            <div className="text-xs opacity-75">
              Deviation:{" "}
              <span
                className={
                  isAboveBand
                    ? "text-warning font-semibold"
                    : isBelowBand
                      ? "text-error font-semibold"
                      : "text-success font-semibold"
                }
              >
                {deviationPct >= 0 ? "+" : ""}
                {deviationPct.toFixed(2)}% ({deviationBps >= 0 ? "+" : ""}
                {deviationBps} bps)
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: PSM Backing Reserves */}
        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body p-4 gap-1">
            <span className="text-xs font-semibold uppercase opacity-70">PSM Backing Reserves</span>
            <div className="text-2xl font-bold font-mono">${formatUSD(reservesNum)}</div>
            <div className="text-xs opacity-75">
              USDC Fees Collected: <span className="font-semibold">${formatUSD(feesNum)}</span>
            </div>
          </div>
        </div>

        {/* Card 3: Debt Ceiling Utilization */}
        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body p-4 gap-1">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold uppercase opacity-70">Debt Ceiling</span>
              <span className="text-xs font-mono font-semibold">{utilPct.toFixed(1)}%</span>
            </div>
            <div className="text-lg font-bold font-mono truncate">
              {formatUSD(mintedNum, 0)} / {formatUSD(ceilingNum, 0)}
            </div>
            <progress
              className={`progress w-full h-2 mt-1 ${progressClass}`}
              value={Math.min(utilPct, 100)}
              max={100}
            />
          </div>
        </div>

        {/* Card 4: Circuit Breaker Status */}
        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body p-4 gap-1">
            <span className="text-xs font-semibold uppercase opacity-70">Circuit Breaker</span>
            <div className="flex items-center gap-2 mt-0.5">
              {paused ? (
                <>
                  <ExclamationTriangleIcon className="h-6 w-6 text-error" />
                  <span className="text-2xl font-bold text-error">PAUSED</span>
                </>
              ) : (
                <>
                  <ShieldCheckIcon className="h-6 w-6 text-success" />
                  <span className="text-2xl font-bold text-success">ACTIVE</span>
                </>
              )}
            </div>
            <div className="text-xs opacity-75">
              Fees: tin <span className="font-mono">{(tinBps / 100).toFixed(2)}%</span> · tout{" "}
              <span className="font-mono">{(toutBps / 100).toFixed(2)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PsmStatsBar;
