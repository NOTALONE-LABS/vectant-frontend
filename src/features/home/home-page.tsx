"use client";

import { useTranslations } from "use-intl";
import { useMe } from "@/lib/api/queries";
import { AttentionCard } from "./attention-card";
import { BalanceCard } from "./balance-card";
import { CashflowCard } from "./cashflow-card";
import { RecentActivity } from "./recent-activity";
import { SetupChecklist } from "./setup-checklist";

function partOfDay() {
  const hour = new Date().getHours();
  return hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
}

export function HomePage() {
  const t = useTranslations("home");
  const { data: me } = useMe();

  return (
    <>
      <h1 className="min-h-[var(--text-h1-line)] text-h1">{me ? t("greeting", { part: partOfDay(), name: me.user.givenName }) : ""}</h1>
      {/* Two columns from 1280; below that: balance, money in and out, needs attention, recent activity. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-5 md:gap-6">
          <BalanceCard />
          <CashflowCard />
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-5 md:gap-6 empty:hidden">
          <SetupChecklist />
          <AttentionCard />
        </div>
      </div>
      <RecentActivity />
    </>
  );
}
