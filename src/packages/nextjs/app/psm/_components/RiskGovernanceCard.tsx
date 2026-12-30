"use client";

import React, { useState } from "react";
import { parseEther } from "viem";
import { useAccount } from "wagmi";
import { PauseCircleIcon, PlayCircleIcon, ShieldExclamationIcon } from "@heroicons/react/24/outline";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

const RiskGovernanceCard = () => {
  const { address } = useAccount();
  const [tinInput, setTinInput] = useState("10");
  const [toutInput, setToutInput] = useState("10");
  const [ceilingInput, setCeilingInput] = useState("1000000");
  const [pauseReasonInput, setPauseReasonInput] = useState("SVB Crisis: USDC Depeg Protection");
  const [isUpdating, setIsUpdating] = useState(false);

  const { data: paused } = useScaffoldReadContract({ contractName: "MyUSDPSM", functionName: "paused" });
  const { data: publicDemoMode } = useScaffoldReadContract({
    contractName: "MyUSDPSM",
    functionName: "publicDemoMode",
  });
  const { data: owner } = useScaffoldReadContract({ contractName: "MyUSDPSM", functionName: "owner" });

  const { writeContractAsync: writePSM } = useScaffoldWriteContract({ contractName: "MyUSDPSM" });

  const canGovern = Boolean(address && (publicDemoMode || (owner && address.toLowerCase() === owner.toLowerCase())));

  const handleSetFees = async (newTin?: number, newTout?: number) => {
    const tInVal = newTin ?? Number(tinInput);
    const tOutVal = newTout ?? Number(toutInput);
    if (!Number.isInteger(tInVal) || !Number.isInteger(tOutVal) || tInVal < 0 || tOutVal < 0) return;
    setIsUpdating(true);
    try {
      await writePSM({
        functionName: "setFees",
        args: [BigInt(tInVal), BigInt(tOutVal)],
      });
      setTinInput(String(tInVal));
      setToutInput(String(tOutVal));
    } catch (error) {
      console.error("Failed to update fees:", error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSetCeiling = async (newCeilingStr?: string) => {
    const val = (newCeilingStr ?? ceilingInput).trim();
    if (!val || Number.isNaN(Number(val)) || Number(val) < 0) return;
    setIsUpdating(true);
    try {
      await writePSM({
        functionName: "setDebtCeiling",
        args: [parseEther(val)],
      });
      setCeilingInput(val);
    } catch (error) {
      console.error("Failed to update debt ceiling:", error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleTogglePause = async () => {
    setIsUpdating(true);
    try {
      if (paused) {
        await writePSM({ functionName: "unpause" });
      } else {
        await writePSM({
          functionName: "pause",
          args: [pauseReasonInput.trim() || "Emergency Circuit Breaker"],
        });
      }
    } catch (error) {
      console.error("Failed to toggle pause:", error);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="card bg-base-100 border border-base-300 shadow-lg">
      <div className="card-body gap-4">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <h2 className="card-title text-xl m-0">
            <ShieldExclamationIcon className="h-5 w-5" />
            Risk Governance &amp; Circuit Breaker
          </h2>
          {publicDemoMode ? (
            <span className="badge badge-info badge-outline">Public Demo Governance: Enabled</span>
          ) : (
            <span className="badge badge-warning badge-outline">Owner Only</span>
          )}
        </div>

        {/* Educational Case Study Banner */}
        <div className="bg-base-200 rounded-lg p-3 text-xs leading-relaxed">
          <span className="font-bold">Case Study — March 2023 Silicon Valley Bank (SVB) Crisis: </span>
          When SVB collapsed, $3.3B of USDC reserves were frozen and USDC briefly depegged to ~$0.87. Because
          MakerDAO&apos;s PSM swapped USDC ↔ DAI 1:1, arbitrageurs dumped depegged USDC into the PSM, pulling DAI down
          to ~$0.89. Protocols mitigate this contagion using <b>debt ceilings</b>, defensive <b>tin fees</b>, and an
          emergency <b>circuit breaker</b>.
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Fees Control */}
          <div className="border border-base-300 rounded-lg p-3 flex flex-col gap-2">
            <div className="text-xs font-bold uppercase opacity-70">Swap Fees (bps, max 500)</div>
            <div className="grid grid-cols-2 gap-2">
              <label className="form-control">
                <span className="label-text text-xs mb-1">tin (USDC→MyUSD)</span>
                <input
                  type="number"
                  min={0}
                  max={500}
                  className="input input-bordered input-sm font-mono"
                  value={tinInput}
                  onChange={e => setTinInput(e.target.value)}
                />
              </label>
              <label className="form-control">
                <span className="label-text text-xs mb-1">tout (MyUSD→USDC)</span>
                <input
                  type="number"
                  min={0}
                  max={500}
                  className="input input-bordered input-sm font-mono"
                  value={toutInput}
                  onChange={e => setToutInput(e.target.value)}
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                className="btn btn-xs btn-ghost border border-base-300"
                disabled={!canGovern || isUpdating}
                onClick={() => handleSetFees(10, 10)}
              >
                Normal: 0.10% / 0.10%
              </button>
              <button
                className="btn btn-xs btn-warning btn-outline"
                disabled={!canGovern || isUpdating}
                onClick={() => handleSetFees(200, 10)}
              >
                Defense: 2.00% / 0.10%
              </button>
            </div>
            <button
              className="btn btn-sm btn-primary btn-outline mt-auto"
              disabled={!canGovern || isUpdating}
              onClick={() => handleSetFees()}
            >
              Update Fees
            </button>
          </div>

          {/* Debt Ceiling Control */}
          <div className="border border-base-300 rounded-lg p-3 flex flex-col gap-2">
            <div className="text-xs font-bold uppercase opacity-70">Debt Ceiling (MyUSD)</div>
            <label className="form-control">
              <span className="label-text text-xs mb-1">Max net MyUSD mintable via PSM</span>
              <input
                type="text"
                inputMode="decimal"
                className="input input-bordered input-sm font-mono"
                value={ceilingInput}
                onChange={e => setCeilingInput(e.target.value)}
              />
            </label>
            <div className="flex flex-wrap gap-1">
              {["100000", "500000", "1000000"].map(preset => (
                <button
                  key={preset}
                  className="btn btn-xs btn-ghost border border-base-300"
                  disabled={!canGovern || isUpdating}
                  onClick={() => handleSetCeiling(preset)}
                >
                  {Number(preset).toLocaleString("en-US")}
                </button>
              ))}
            </div>
            <button
              className="btn btn-sm btn-primary btn-outline mt-auto"
              disabled={!canGovern || isUpdating}
              onClick={() => handleSetCeiling()}
            >
              Update Ceiling
            </button>
          </div>

          {/* Emergency Circuit Breaker */}
          <div className="border border-base-300 rounded-lg p-3 flex flex-col gap-2">
            <div className="text-xs font-bold uppercase opacity-70">Emergency Circuit Breaker</div>
            <label className="form-control">
              <span className="label-text text-xs mb-1">Pause Reason</span>
              <input
                type="text"
                className="input input-bordered input-sm"
                value={pauseReasonInput}
                onChange={e => setPauseReasonInput(e.target.value)}
                disabled={Boolean(paused)}
              />
            </label>
            <button
              className={`btn btn-sm mt-auto ${paused ? "btn-success" : "btn-error"}`}
              disabled={!canGovern || isUpdating}
              onClick={handleTogglePause}
            >
              {paused ? (
                <>
                  <PlayCircleIcon className="h-4 w-4" />
                  Unpause PSM
                </>
              ) : (
                <>
                  <PauseCircleIcon className="h-4 w-4" />
                  Pause PSM (SVB Emergency)
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RiskGovernanceCard;
