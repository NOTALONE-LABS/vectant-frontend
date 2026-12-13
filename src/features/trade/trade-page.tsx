"use client";

import { useState } from "react";
import { useTranslations } from "use-intl";
import { RestrictedState } from "@/components/shared/states";
import { Alert } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/page";
import { Card } from "@/components/ui/primitives";
import { Tabs, TabsContent, TabsList } from "@/components/ui/tabs";
import { useAccess } from "@/lib/access";
import { useMe } from "@/lib/api/queries";
import { useOrders, usePortfolio } from "./api";
import { MarketsList } from "./markets-list";
import { OrdersList } from "./orders-list";
import { PortfolioList, PortfolioSummary } from "./portfolio";

type Tab = "markets" | "portfolio" | "orders";

/** Trade: what the business holds, every market, and its orders. */
export function TradePage() {
  const t = useTranslations("trade");
  const { ready, can, isAvailable } = useAccess();
  const me = useMe();
  const portfolio = usePortfolio();
  const open = useOrders("open");
  const [tab, setTab] = useState<Tab>("markets");

  if (ready && (!can("trade.view") || !isAvailable("trade"))) {
    return (
      <>
        <PageHeader title={t("title")} />
        <Card><RestrictedState /></Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title={t("title")} />
      {me.data && me.data.business.verification !== "approved" && <Alert title={t("verifyFirstTitle")}>{t("verifyFirstBody")}</Alert>}
      <PortfolioSummary portfolio={portfolio.data} />
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="grid gap-5">
        <TabsList
          items={[
            { value: "markets", label: t("tabs.markets") },
            { value: "portfolio", label: t("tabs.portfolio") },
            { value: "orders", label: t("tabs.orders"), count: open.data?.items.length || undefined },
          ]}
        />
        <TabsContent value="markets"><MarketsList /></TabsContent>
        <TabsContent value="portfolio"><PortfolioList onBrowse={() => setTab("markets")} /></TabsContent>
        <TabsContent value="orders"><OrdersList /></TabsContent>
      </Tabs>
    </>
  );
}
