"use client";

import ArbitrageLabCard from "./_components/ArbitrageLabCard";
import PsmEventsTable from "./_components/PsmEventsTable";
import PsmStatsBar from "./_components/PsmStatsBar";
import PsmSwapCard from "./_components/PsmSwapCard";
import RiskGovernanceCard from "./_components/RiskGovernanceCard";
import type { NextPage } from "next";
import Link from "next/link";

const PsmPage: NextPage = () => {
  return (
    <div className="flex items-center flex-col flex-grow pt-8 pb-16">
      <div className="px-5 w-full max-w-7xl mx-auto flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold m-0">Peg Stability Module (PSM)</h1>
              <span className="badge badge-primary badge-outline">Extension Demo</span>
            </div>
            <p className="text-sm opacity-75 mt-1 m-0">
              MakerDAO-inspired 1:1 USDC ↔ MyUSD swap vault, DEX arbitrage lab, debt ceiling governance &amp; SVB
              circuit breaker.
            </p>
          </div>
          <Link href="/dashboard" className="btn btn-sm btn-outline">
            ← Back to Core Dashboard
          </Link>
        </div>

        <PsmStatsBar />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <PsmSwapCard />
          <ArbitrageLabCard />
        </div>

        <RiskGovernanceCard />

        <PsmEventsTable />
      </div>
    </div>
  );
};

export default PsmPage;
