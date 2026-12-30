"use client";

import React from "react";
import { Address } from "@scaffold-ui/components";
import { formatEther, formatUnits } from "viem";
import { useScaffoldEventHistory } from "~~/hooks/scaffold-eth";

type MergedPsmEvent = {
  key: string;
  eventName: "GemSold" | "GemBought" | "Paused" | "Unpaused";
  blockNumber: bigint;
  logIndex: number;
  actor?: `0x${string}`;
  details: string;
  fee: string;
};

const PsmEventsTable = () => {
  const { data: soldEvents, isLoading: soldLoading } = useScaffoldEventHistory({
    contractName: "MyUSDPSM",
    eventName: "GemSold",
    watch: true,
    blockData: false,
    transactionData: false,
    receiptData: false,
  });

  const { data: boughtEvents, isLoading: boughtLoading } = useScaffoldEventHistory({
    contractName: "MyUSDPSM",
    eventName: "GemBought",
    watch: true,
    blockData: false,
    transactionData: false,
    receiptData: false,
  });

  const { data: pausedEvents, isLoading: pausedLoading } = useScaffoldEventHistory({
    contractName: "MyUSDPSM",
    eventName: "Paused",
    watch: true,
    blockData: false,
    transactionData: false,
    receiptData: false,
  });

  const { data: unpausedEvents, isLoading: unpausedLoading } = useScaffoldEventHistory({
    contractName: "MyUSDPSM",
    eventName: "Unpaused",
    watch: true,
    blockData: false,
    transactionData: false,
    receiptData: false,
  });

  const isLoading = soldLoading || boughtLoading || pausedLoading || unpausedLoading;

  const merged: MergedPsmEvent[] = [
    ...(soldEvents ?? []).map((e, i) => ({
      key: `sold-${e.blockNumber}-${e.logIndex ?? i}`,
      eventName: "GemSold" as const,
      blockNumber: e.blockNumber ?? 0n,
      logIndex: e.logIndex ?? i,
      actor: e.args?.user as `0x${string}` | undefined,
      details: `${Number(formatUnits(e.args?.usdcIn ?? 0n, 6)).toLocaleString("en-US", {
        maximumFractionDigits: 2,
      })} USDC → ${Number(formatEther(e.args?.myUSDOut ?? 0n)).toLocaleString("en-US", {
        maximumFractionDigits: 2,
      })} MyUSD`,
      fee: `${Number(formatUnits(e.args?.feeUSDC ?? 0n, 6)).toLocaleString("en-US", {
        maximumFractionDigits: 4,
      })} USDC`,
    })),
    ...(boughtEvents ?? []).map((e, i) => ({
      key: `bought-${e.blockNumber}-${e.logIndex ?? i}`,
      eventName: "GemBought" as const,
      blockNumber: e.blockNumber ?? 0n,
      logIndex: e.logIndex ?? i,
      actor: e.args?.user as `0x${string}` | undefined,
      details: `${Number(formatEther(e.args?.myUSDIn ?? 0n)).toLocaleString("en-US", {
        maximumFractionDigits: 2,
      })} MyUSD → ${Number(formatUnits(e.args?.usdcOut ?? 0n, 6)).toLocaleString("en-US", {
        maximumFractionDigits: 2,
      })} USDC`,
      fee: `${Number(formatUnits(e.args?.feeUSDC ?? 0n, 6)).toLocaleString("en-US", {
        maximumFractionDigits: 4,
      })} USDC`,
    })),
    ...(pausedEvents ?? []).map((e, i) => ({
      key: `paused-${e.blockNumber}-${e.logIndex ?? i}`,
      eventName: "Paused" as const,
      blockNumber: e.blockNumber ?? 0n,
      logIndex: e.logIndex ?? i,
      actor: e.args?.account as `0x${string}` | undefined,
      details: e.args?.reason || "Emergency pause",
      fee: "—",
    })),
    ...(unpausedEvents ?? []).map((e, i) => ({
      key: `unpaused-${e.blockNumber}-${e.logIndex ?? i}`,
      eventName: "Unpaused" as const,
      blockNumber: e.blockNumber ?? 0n,
      logIndex: e.logIndex ?? i,
      actor: e.args?.account as `0x${string}` | undefined,
      details: "Resumed PSM swaps",
      fee: "—",
    })),
  ].sort((a, b) => {
    if (a.blockNumber !== b.blockNumber) return Number(b.blockNumber - a.blockNumber);
    return b.logIndex - a.logIndex;
  });

  const badgeClass = (name: MergedPsmEvent["eventName"]) => {
    switch (name) {
      case "GemSold":
        return "badge-primary";
      case "GemBought":
        return "badge-secondary";
      case "Paused":
        return "badge-error";
      case "Unpaused":
        return "badge-success";
    }
  };

  return (
    <div className="card bg-base-100 border border-base-300 shadow-lg">
      <div className="card-body gap-3">
        <div className="flex justify-between items-center">
          <h2 className="card-title text-xl m-0">PSM Activity Log</h2>
          <span className="text-xs opacity-70">{merged.length} events</span>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-6">
            <span className="loading loading-spinner loading-md" />
          </div>
        ) : merged.length === 0 ? (
          <div className="text-center py-6 text-sm opacity-70">No PSM events recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Actor</th>
                  <th>Details</th>
                  <th>Fee</th>
                  <th className="text-right">Block</th>
                </tr>
              </thead>
              <tbody>
                {merged.slice(0, 20).map(ev => (
                  <tr key={ev.key}>
                    <td>
                      <span className={`badge badge-sm ${badgeClass(ev.eventName)}`}>{ev.eventName}</span>
                    </td>
                    <td>{ev.actor ? <Address address={ev.actor} /> : "—"}</td>
                    <td className="font-mono text-xs">{ev.details}</td>
                    <td className="font-mono text-xs">{ev.fee}</td>
                    <td className="font-mono text-xs text-right">#{ev.blockNumber.toString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PsmEventsTable;
