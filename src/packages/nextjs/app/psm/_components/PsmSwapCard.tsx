"use client";

import React, { useMemo, useState } from "react";
import { formatEther, formatUnits, parseUnits } from "viem";
import { useAccount, useBalance } from "wagmi";
import { ArrowsRightLeftIcon, BanknotesIcon } from "@heroicons/react/24/outline";
import { useDeployedContractInfo, useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

const safeParseUSDC = (value: string): bigint => {
  const trimmed = value.trim();
  if (!trimmed || Number.isNaN(Number(trimmed)) || Number(trimmed) <= 0) return 0n;
  try {
    return parseUnits(trimmed, 6);
  } catch {
    return 0n;
  }
};

const PsmSwapCard = () => {
  const { address } = useAccount();
  const [mode, setMode] = useState<"sellGem" | "buyGem">("sellGem");
  const [amountInput, setAmountInput] = useState("10000");
  const [isSwapping, setIsSwapping] = useState(false);
  const [isFauceting, setIsFauceting] = useState(false);

  const { data: psmInfo } = useDeployedContractInfo({ contractName: "MyUSDPSM" });
  const { data: ethBalance } = useBalance({ address });

  const { data: usdcBalance } = useScaffoldReadContract({
    contractName: "MockUSDC",
    functionName: "balanceOf",
    args: [address],
  });

  const { data: myUSDBalance } = useScaffoldReadContract({
    contractName: "MyUSD",
    functionName: "balanceOf",
    args: [address],
  });

  const { data: usdcAllowance } = useScaffoldReadContract({
    contractName: "MockUSDC",
    functionName: "allowance",
    args: [address, psmInfo?.address],
  });

  const { data: myUSDAllowance } = useScaffoldReadContract({
    contractName: "MyUSD",
    functionName: "allowance",
    args: [address, psmInfo?.address],
  });

  const { data: paused } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "paused",
  });

  const { data: tin } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "tin",
  });

  const { data: tout } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "tout",
  });

  const { data: availableCeiling } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "availableDebtCeiling",
  });

  const { data: usdcReserves } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "usdcReserves",
  });

  const parsedUSDC = useMemo(() => safeParseUSDC(amountInput), [amountInput]);

  const { data: sellPreview } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "previewSellGem",
    args: [parsedUSDC],
  });

  const { data: buyPreview } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "previewBuyGem",
    args: [parsedUSDC],
  });

  const { writeContractAsync: writeUSDC } = useScaffoldWriteContract({ contractName: "MockUSDC" });
  const { writeContractAsync: writeMyUSD } = useScaffoldWriteContract({ contractName: "MyUSD" });
  const { writeContractAsync: writePSM } = useScaffoldWriteContract({ contractName: "MyUSDPSM" });

  const handleFaucet = async (usdcWhole: number) => {
    setIsFauceting(true);
    try {
      await writeUSDC({
        functionName: "faucet",
        args: [BigInt(usdcWhole) * 1_000_000n],
      });
    } catch (error) {
      console.error("Faucet failed:", error);
    } finally {
      setIsFauceting(false);
    }
  };

  const handleSwap = async () => {
    if (!psmInfo?.address || parsedUSDC === 0n) return;
    setIsSwapping(true);
    try {
      if (mode === "sellGem") {
        if ((usdcAllowance ?? 0n) < parsedUSDC) {
          await writeUSDC({
            functionName: "approve",
            args: [psmInfo.address, parsedUSDC],
          });
        }
        await writePSM({
          functionName: "sellGem",
          args: [parsedUSDC],
        });
      } else {
        const myUSDRequired = buyPreview?.[0] ?? parsedUSDC * 10n ** 12n;
        if ((myUSDAllowance ?? 0n) < myUSDRequired) {
          await writeMyUSD({
            functionName: "approve",
            args: [psmInfo.address, myUSDRequired],
          });
        }
        await writePSM({
          functionName: "buyGem",
          args: [parsedUSDC],
        });
      }
    } catch (error) {
      console.error("PSM swap failed:", error);
    } finally {
      setIsSwapping(false);
    }
  };

  const usdcBalNum = Number(formatUnits(usdcBalance ?? 0n, 6));
  const myUSDBalNum = Number(formatEther(myUSDBalance ?? 0n));
  const ethBalNum = Number(formatEther(ethBalance?.value ?? 0n));
  const availCeilingNum = Number(formatEther(availableCeiling ?? 0n));
  const reservesNum = Number(formatUnits(usdcReserves ?? 0n, 6));

  const sellOut = sellPreview ? Number(formatEther(sellPreview[0])) : 0;
  const sellFee = sellPreview ? Number(formatUnits(sellPreview[1], 6)) : 0;
  const buyMyUSDReq = buyPreview ? Number(formatEther(buyPreview[0])) : 0;
  const buyUSDCOut = buyPreview ? Number(formatUnits(buyPreview[1], 6)) : 0;
  const buyFee = buyPreview ? Number(formatUnits(buyPreview[2], 6)) : 0;

  const exceedsCeiling = mode === "sellGem" && (sellPreview?.[0] ?? 0n) > (availableCeiling ?? 0n);
  const exceedsReserves = mode === "buyGem" && parsedUSDC > (usdcReserves ?? 0n);
  const insufficientBalance =
    mode === "sellGem" ? parsedUSDC > (usdcBalance ?? 0n) : (buyPreview?.[0] ?? 0n) > (myUSDBalance ?? 0n);

  const canSwap = Boolean(
    address && !paused && parsedUSDC > 0n && !exceedsCeiling && !exceedsReserves && !insufficientBalance,
  );

  return (
    <div className="card bg-base-100 border border-base-300 shadow-lg">
      <div className="card-body gap-4">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <h2 className="card-title text-xl m-0">
            <ArrowsRightLeftIcon className="h-5 w-5" />
            PSM 1:1 Swap
          </h2>
          <div className="flex items-center gap-2">
            <button
              className="btn btn-xs btn-outline btn-secondary"
              disabled={!address || isFauceting}
              onClick={() => handleFaucet(10_000)}
            >
              <BanknotesIcon className="h-3.5 w-3.5" />
              +10,000 USDC
            </button>
            <button
              className="btn btn-xs btn-outline btn-secondary"
              disabled={!address || isFauceting}
              onClick={() => handleFaucet(50_000)}
            >
              <BanknotesIcon className="h-3.5 w-3.5" />
              +50,000 USDC
            </button>
          </div>
        </div>

        {/* Wallet balances */}
        <div className="grid grid-cols-3 gap-2 bg-base-200 rounded-lg p-3 text-center text-xs">
          <div>
            <div className="opacity-70">MockUSDC (6d)</div>
            <div className="font-mono font-bold text-sm">
              {usdcBalNum.toLocaleString("en-US", { maximumFractionDigits: 2 })}
            </div>
          </div>
          <div>
            <div className="opacity-70">MyUSD (18d)</div>
            <div className="font-mono font-bold text-sm">
              {myUSDBalNum.toLocaleString("en-US", { maximumFractionDigits: 2 })}
            </div>
          </div>
          <div>
            <div className="opacity-70">ETH Balance</div>
            <div className="font-mono font-bold text-sm">{ethBalNum.toFixed(4)}</div>
          </div>
        </div>

        {/* Mode Tabs */}
        <div role="tablist" className="tabs tabs-boxed">
          <button
            role="tab"
            className={`tab font-semibold ${mode === "sellGem" ? "tab-active" : ""}`}
            onClick={() => setMode("sellGem")}
          >
            USDC → MyUSD (sellGem)
          </button>
          <button
            role="tab"
            className={`tab font-semibold ${mode === "buyGem" ? "tab-active" : ""}`}
            onClick={() => setMode("buyGem")}
          >
            MyUSD → USDC (buyGem)
          </button>
        </div>

        {/* Input */}
        <div className="form-control">
          <div className="flex justify-between items-center mb-1">
            <label className="label-text text-xs font-semibold">
              {mode === "sellGem" ? "Amount USDC to deposit" : "Nominal USDC amount to redeem"}
            </label>
            <div className="flex gap-1">
              {[1000, 10000, 25000].map(preset => (
                <button
                  key={preset}
                  className="btn btn-xs btn-ghost border border-base-300"
                  onClick={() => setAmountInput(String(preset))}
                >
                  {preset.toLocaleString("en-US")}
                </button>
              ))}
            </div>
          </div>
          <label className="input input-bordered flex items-center gap-2">
            <input
              type="text"
              inputMode="decimal"
              className="grow font-mono"
              value={amountInput}
              onChange={e => setAmountInput(e.target.value)}
              placeholder="e.g. 10000"
            />
            <span className="badge badge-neutral font-mono">{mode === "sellGem" ? "USDC" : "MyUSD"}</span>
          </label>
        </div>

        {/* Live Preview */}
        <div className="bg-base-200/70 rounded-lg p-3 text-sm space-y-1.5">
          {mode === "sellGem" ? (
            <>
              <div className="flex justify-between">
                <span className="opacity-75">tin Fee ({(Number(tin ?? 0n) / 100).toFixed(2)}%)</span>
                <span className="font-mono">{sellFee.toLocaleString("en-US", { maximumFractionDigits: 4 })} USDC</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span>Estimated MyUSD Received</span>
                <span className="font-mono text-primary">
                  {sellOut.toLocaleString("en-US", { maximumFractionDigits: 4 })} MyUSD
                </span>
              </div>
              <div className="flex justify-between text-xs opacity-70 pt-1 border-t border-base-300">
                <span>Remaining Debt Ceiling</span>
                <span className="font-mono">
                  {availCeilingNum.toLocaleString("en-US", { maximumFractionDigits: 2 })} MyUSD
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="flex justify-between">
                <span className="opacity-75">MyUSD Burned</span>
                <span className="font-mono">
                  {buyMyUSDReq.toLocaleString("en-US", { maximumFractionDigits: 4 })} MyUSD
                </span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-75">tout Fee ({(Number(tout ?? 0n) / 100).toFixed(2)}%)</span>
                <span className="font-mono">{buyFee.toLocaleString("en-US", { maximumFractionDigits: 4 })} USDC</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span>Estimated USDC Received</span>
                <span className="font-mono text-primary">
                  {buyUSDCOut.toLocaleString("en-US", { maximumFractionDigits: 4 })} USDC
                </span>
              </div>
              <div className="flex justify-between text-xs opacity-70 pt-1 border-t border-base-300">
                <span>Available PSM USDC Reserves</span>
                <span className="font-mono">
                  {reservesNum.toLocaleString("en-US", { maximumFractionDigits: 2 })} USDC
                </span>
              </div>
            </>
          )}
        </div>

        {/* Inline Warnings */}
        {paused && (
          <div className="text-xs text-error font-semibold">
            Swaps are currently disabled because the Circuit Breaker is paused.
          </div>
        )}
        {!paused && exceedsCeiling && (
          <div className="text-xs text-error font-semibold">
            Amount exceeds remaining PSM Debt Ceiling. Lower your amount or raise the ceiling below.
          </div>
        )}
        {!paused && exceedsReserves && (
          <div className="text-xs text-error font-semibold">Amount exceeds available PSM USDC reserves.</div>
        )}
        {!paused && !exceedsCeiling && !exceedsReserves && insufficientBalance && (
          <div className="text-xs text-warning font-semibold">
            Insufficient {mode === "sellGem" ? "USDC" : "MyUSD"} balance.{" "}
            {mode === "sellGem" ? "Use the MockUSDC faucet buttons above." : "Mint MyUSD via sellGem or Engine."}
          </div>
        )}

        <button className="btn btn-primary w-full" disabled={!canSwap || isSwapping} onClick={handleSwap}>
          {isSwapping && <span className="loading loading-spinner loading-sm" />}
          {paused
            ? "PSM Paused (Circuit Breaker)"
            : mode === "sellGem"
              ? "Swap USDC → MyUSD (sellGem)"
              : "Redeem MyUSD → USDC (buyGem)"}
        </button>
      </div>
    </div>
  );
};

export default PsmSwapCard;
