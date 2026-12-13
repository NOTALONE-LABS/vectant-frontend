"use client";

import Decimal from "decimal.js";
import { MessageCircle, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import { amountValid } from "@/components/shared/amount-input";
import { ConfirmIdentity } from "@/components/shared/confirm-identity";
import { FlowPanel } from "@/components/shared/flow-panel";
import { PickGroup } from "@/components/shared/pick";
import { QuoteSummary } from "@/components/shared/quote-summary";
import { ResultHeader } from "@/components/shared/result";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { Alert, KeyValues, Timeline } from "@/components/ui/feedback";
import { TextField } from "@/components/ui/field";
import { Avatar, Card, Chip, Skeleton } from "@/components/ui/primitives";
import { EmptyState } from "@/components/ui/page";
import { Tabs, TabsContent, TabsList } from "@/components/ui/tabs";
import { openChat } from "@/features/chat/store";
import { useErrorMessage } from "@/lib/api/errors";
import { useHoldings, useMe, useMembers, useQuote, useRates, useRecipients, useSend } from "@/lib/api/queries";
import type { Holding, Recipient, SendRequest, Transaction } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { money } from "@/lib/money";
import { initials } from "@/lib/utils";
import { AmountField, drafts, HoldingGroups, indicativeRate, isCrypto, labelOf, RateDivider, SourceRow, StepHeading, Summary, useFeeRate, useRateLine, valueIn } from "./parts";
import { useMoveFlow, type MoveFlow } from "./store";
import { NETWORK_FEE, SignWithWallet } from "./sign-with-wallet";
import { useTimelineSteps } from "./timeline";

type Stage = "to" | "from" | "amount" | "review" | "identity" | "sign" | "result";
type Tab = "recipients" | "myAccounts" | "walletAddress";

interface Draft {
  stage: Stage;
  fromId?: string;
  tab: Tab;
  recipientId?: string;
  methodId?: string;
  address: string;
  amount: string;
  side: "send" | "receive";
  reference: string;
  when: "now" | "later";
  date: string;
  ack: boolean;
}

const BLANK: Draft = { stage: "to", tab: "recipients", address: "", amount: "", side: "send", reference: "", when: "now", date: "", ack: false };
const STEP: Record<Stage, number | undefined> = { to: 1, from: 1, amount: 2, review: 3, identity: 4, sign: 4, result: undefined };
const APPROVAL_LIMIT_USD = 10_000;
const ADDRESS: Record<string, RegExp> = { Ethereum: /^0x[0-9a-fA-F]{40}$/, Aptos: /^0x[0-9a-fA-F]{1,64}$/ };

/** Starts from the saved draft unless the caller asked for something specific. */
function initialDraft(flow: Extract<MoveFlow, { kind: "send" }>): Draft {
  const saved = drafts.read<Draft>("send");
  // A recipient alone (e.g. just added from this flow) keeps the rest of the draft.
  const asked = flow.fromHoldingId || flow.amount;
  const base = saved && !asked ? { ...saved, stage: saved.stage === "identity" || saved.stage === "sign" || saved.stage === "result" ? "review" : saved.stage } : BLANK;
  return {
    ...base,
    ...(flow.recipientId && { recipientId: flow.recipientId, tab: "recipients" as const, stage: "amount" as const }),
    ...(flow.fromHoldingId && { fromId: flow.fromHoldingId }),
    ...(flow.amount && { amount: flow.amount, side: "send" as const }),
  };
}

export function SendFlow({ flow }: { flow: Extract<MoveFlow, { kind: "send" }> }) {
  const t = useTranslations("move");
  const tc = useTranslations("common");
  const format = useFormat();
  const href = useLocalePath();
  const errorMessage = useErrorMessage();
  const rateLine = useRateLine();
  const feeRate = useFeeRate();
  const { close, open } = useMoveFlow();

  const [d, setD] = useState<Draft>(() => initialDraft(flow));
  const [result, setResult] = useState<Transaction | null>(null);
  const [search, setSearch] = useState("");
  // The earliest date a payment can be scheduled for, fixed when the flow opens.
  const [tomorrow] = useState(() => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));
  const update = (patch: Partial<Draft>) =>
    setD((prev) => {
      const next = { ...prev, ...patch };
      drafts.write("send", next);
      return next;
    });

  const holdingsQ = useHoldings();
  const recipientsQ = useRecipients();
  const { data: me } = useMe();
  const { data: rates } = useRates();
  const { data: members } = useMembers();
  const sendM = useSend();

  const holdings = useMemo(() => holdingsQ.data?.items ?? [], [holdingsQ.data]);
  const funded = holdings.filter((h) => Number(h.balance.amount) > 0);
  const recipients = recipientsQ.data?.items ?? [];

  const cryptoTab = d.tab === "walletAddress";
  const defaultFrom = (crypto: boolean) =>
    (crypto ? funded.find((h) => h.asset === "USDC") ?? funded.find((h) => h.kind === "crypto") : funded.find((h) => h.asset === "USD") ?? funded.find((h) => h.kind === "cash")) ?? funded[0];
  const from: Holding | undefined = holdings.find((h) => h.id === d.fromId) ?? defaultFrom(cryptoTab);

  const recipient = recipients.find((r) => r.id === d.recipientId);
  const method = recipient?.methods.find((m) => m.id === d.methodId) ?? recipient?.methods[0];
  const chain = from?.chain ?? "Ethereum";
  const addressOk = (ADDRESS[chain] ?? /^.{10,}$/).test(d.address.trim());
  const destAsset = cryptoTab ? from?.asset : method?.currency;
  const toName = cryptoTab ? `${d.address.slice(0, 6)}…${d.address.slice(-4)}` : recipient?.name ?? "";
  const toCrypto = cryptoTab || method?.kind === "wallet";
  // Wallets are non-custodial: money leaving one is signed by the member's own wallet, not confirmed by us.
  const fromWallet = from?.kind === "crypto";

  // The quote follows whichever amount the user typed last.
  const quoteQ = useQuote(
    from && destAsset && d.amount ? { from: from.asset, to: destAsset, amount: d.amount, side: d.side, route: "external" } : null,
  );
  const quote = quoteQ.data;
  const sendValue = d.side === "send" ? d.amount : quote?.send.amount ?? "";
  const getsValue = d.side === "receive" ? d.amount : quote?.receive.amount ?? "";
  const sendMoney = from ? money(sendValue || "0", from.asset) : undefined;
  const getsMoney = destAsset ? money(getsValue || "0", destAsset) : undefined;
  const amountOk = from && amountValid(sendValue, from.balance) && Number(getsValue) > 0;
  const dateOk = d.when === "now" || (d.date && d.date >= tomorrow);

  // Approval: the same rule the server applies. The server stays the judge; this only sets expectations.
  const approvers = (members?.items ?? []).filter((m) => m.id !== me?.user.id && m.status === "active" && (m.role === "owner" || m.role === "finance"));
  const needsApproval = d.when === "now" && me?.user.role !== "owner" && sendMoney !== undefined && valueIn(sendMoney, rates).gt(APPROVAL_LIMIT_USD);
  const required = Math.min(2, approvers.length);
  const orList = new Intl.ListFormat(format.locale, { type: "disjunction" }).format(approvers.map((m) => m.name));
  const andList = new Intl.ListFormat(format.locale, { type: "conjunction" }).format(approvers.map((m) => m.name));
  const scheduledDate = d.date ? new Intl.DateTimeFormat(format.locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${d.date}T09:00:00`)) : "";

  const submit = () => {
    if (!from || !sendMoney) return;
    const body: SendRequest = {
      fromHoldingId: from.id,
      amount: sendMoney,
      reference: d.reference.trim() || undefined,
      scheduledFor: d.when === "later" ? new Date(`${d.date}T09:00:00`).toISOString() : undefined,
      ...(cryptoTab ? { address: { chain, value: d.address.trim() } } : { recipientId: recipient?.id, methodId: method?.id }),
    };
    sendM.mutate(body, {
      onSuccess: (tx) => {
        setResult(tx);
        drafts.clear("send");
        setD((prev) => ({ ...prev, stage: "result" }));
      },
      onError: () => setD((prev) => ({ ...prev, stage: "review" })),
    });
  };

  const steps = useTimelineSteps();
  const go = (stage: Stage) => update({ stage });
  const back: Record<Stage, Stage | undefined> = { to: undefined, from: "to", amount: "to", review: "amount", identity: "review", sign: "review", result: undefined };
  const loading = holdingsQ.isPending || recipientsQ.isPending;

  /* ---------------------------------------------------------------- steps */

  let body: React.ReactNode = null;
  let footer: React.ReactNode = null;
  let title = t("send.title");

  if (loading || !from) {
    body = (
      <div className="grid gap-3">
        <Skeleton className="h-16" />
        <Skeleton className="h-10" />
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    );
  } else if (d.stage === "from") {
    const list = cryptoTab ? funded.filter((h) => h.kind === "crypto") : funded;
    body = (
      <>
        <StepHeading>{t("transfer.chooseFrom")}</StepHeading>
        <HoldingGroups holdings={list} value={from.id} label={t("from")} onChange={(id) => update({ fromId: id, stage: "to", amount: "", side: "send" })} />
      </>
    );
  } else if (d.stage === "to") {
    const filtered = recipients.filter((r) => r.name.toLowerCase().includes(search.trim().toLowerCase()));
    const own = holdings.filter((h) => h.id !== from.id);
    body = (
      <>
        <div className="grid gap-2">
          <StepHeading>{t("from")}</StepHeading>
          <SourceRow holding={from} changeLabel={tc("change")} onChange={() => go("from")} />
        </div>
        <div className="grid gap-3">
          <StepHeading
            action={
              <Button variant="ghost" size="sm" onClick={() => open({ kind: "addRecipient", thenSend: true })}>
                <Plus strokeWidth={1.5} />
                {t("send.newRecipient")}
              </Button>
            }
          >
            {t("to")}
          </StepHeading>
          <Tabs
            value={d.tab}
            onValueChange={(v) => {
              const tab = v as Tab;
              // A wallet address can only be paid from crypto.
              const fix = tab === "walletAddress" && from.kind !== "crypto" ? defaultFrom(true)?.id : tab !== "walletAddress" && d.tab === "walletAddress" && from.kind === "crypto" ? defaultFrom(false)?.id : undefined;
              update({ tab, ...(fix && { fromId: fix, amount: "", side: "send" as const }) });
            }}
          >
            <TabsList items={(["recipients", "myAccounts", "walletAddress"] as const).map((v) => ({ value: v, label: t(`send.tabs.${v}`) }))} />
            <TabsContent value="recipients" className="grid gap-3 pt-4 outline-none">
              {recipients.length === 0 ? (
                <EmptyState
                  title={t("send.noRecipientsTitle")}
                  body={t("send.noRecipientsBody")}
                  action={
                    <Button variant="primary" onClick={() => open({ kind: "addRecipient", thenSend: true })}>
                      {t("send.newRecipient")}
                    </Button>
                  }
                />
              ) : (
                <>
                  {recipients.length > 5 && (
                    <TextField label={<span className="sr-only">{t("send.searchRecipients")}</span>} placeholder={t("send.searchRecipients")} value={search} onChange={(e) => setSearch(e.target.value)} type="search" />
                  )}
                  {filtered.length === 0 ? (
                    <p className="py-4 text-center text-body-small text-text-muted">{tc("noResults")}</p>
                  ) : (
                    <PickGroup
                      label={t("send.tabs.recipients")}
                      value={d.recipientId}
                      onChange={(id) => update({ recipientId: id, methodId: undefined })}
                      options={filtered.map((r) => ({
                        value: r.id,
                        lead: <Avatar>{initials(r.name)}</Avatar>,
                        title: r.name,
                        detail: r.methods[0]?.label,
                      }))}
                    />
                  )}
                  {recipient && recipient.methods.length > 1 && <MethodPicker recipient={recipient} value={method?.id} onChange={(id) => update({ methodId: id })} />}
                </>
              )}
            </TabsContent>
            <TabsContent value="myAccounts" className="grid gap-3 pt-4 outline-none">
              <p className="text-body-small text-text-muted">{t("send.myAccountsBody")}</p>
              <div className="grid gap-2">
                {own.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      drafts.clear("send");
                      open({ kind: "transfer", fromHoldingId: from.id, toHoldingId: h.id });
                    }}
                    className="flex min-h-16 items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-start transition-colors duration-fast hover:border-border-strong"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="strong block truncate">{t("send.myAccountsAction", { name: labelOf(h) })}</span>
                      <span className="num block text-body-small text-text-muted">{format.money(h.balance)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </TabsContent>
            <TabsContent value="walletAddress" className="grid gap-3 pt-4 outline-none">
              {from.kind !== "crypto" ? (
                <Alert tone="info" title={t("send.noCrypto")} />
              ) : (
                <>
                  <TextField
                    label={t("send.addressLabel")}
                    mono
                    autoComplete="off"
                    spellCheck={false}
                    value={d.address}
                    onChange={(e) => update({ address: e.target.value.trim() })}
                    hint={t("send.addressHint", { chain })}
                    error={d.address && !addressOk ? t("send.addressInvalid", { chain }) : undefined}
                    trailing={<Chip>{chain}</Chip>}
                  />
                  <p className="text-body-small text-text-muted">{t("send.addressFromHint")}</p>
                </>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </>
    );
    footer = d.tab !== "myAccounts" && (
      <Button variant="primary" size="lg" disabled={cryptoTab ? from.kind !== "crypto" || !addressOk : !recipient} onClick={() => go("amount")}>
        {tc("continue")}
      </Button>
    );
  } else if (d.stage === "amount" && destAsset) {
    const rows = quote
      ? [
          { label: tc("quote.feeWithRate", { rate: feeRate(quote.feeRate) }), value: Number(quote.fee.amount) === 0 ? tc("quote.noFee") : format.money(quote.fee) },
          { label: tc("quote.arrives"), value: quote.arrival },
        ]
      : [];
    body = (
      <>
        <AmountField label={t("send.youSend")} asset={from.asset} value={sendValue} available={from.balance} onChange={(v) => update({ amount: v, side: "send" })} autoFocus={!d.amount} />
        {from.asset !== destAsset && <RateDivider>{rateLine(from.asset, destAsset, quote?.rate ?? indicativeRate(from.asset, destAsset, rates))}</RateDivider>}
        <AmountField label={t("send.recipientGets")} asset={destAsset} value={getsValue} onChange={(v) => update({ amount: v, side: "receive" })} />
        {quote && Number(d.amount) > 0 && <QuoteSummary rows={rows} quote={quote} priceMoves={toCrypto && from.asset !== "USDC"} />}
        {!cryptoTab && (
          <TextField label={t("send.reference")} optional={tc("optional")} hint={t("send.referenceHint")} maxLength={35} value={d.reference} onChange={(e) => update({ reference: e.target.value })} />
        )}
        <div className="grid gap-2">
          <StepHeading>{t("send.when")}</StepHeading>
          <PickGroup
            label={t("send.when")}
            className="grid-cols-2!"
            value={d.when}
            onChange={(v) => update({ when: v, date: v === "later" && !d.date ? tomorrow : d.date })}
            options={[
              { value: "now", title: t("send.now") },
              { value: "later", title: t("send.later") },
            ]}
          />
          {d.when === "later" && <TextField type="date" label={t("send.dateLabel")} min={tomorrow} value={d.date} hint={t("send.dateHint")} onChange={(e) => update({ date: e.target.value })} />}
        </div>
      </>
    );
    footer = (
      <Button variant="primary" size="lg" disabled={!amountOk || !dateOk || quoteQ.isFetching && !quote} onClick={() => go("review")}>
        {tc("review")}
      </Button>
    );
  } else if (d.stage === "review" && sendMoney && getsMoney && quote && destAsset) {
    const summaryValues = { amount: format.money(sendMoney), from: labelOf(from), to: toName, gets: format.money(getsMoney), date: scheduledDate, b: (c: React.ReactNode) => <b>{c}</b> };
    const items = [
      cryptoTab
        ? { label: t("send.toAddress"), value: <span className="font-mono text-mono [overflow-wrap:anywhere]">{d.address}</span> }
        : { label: t("send.toAccount"), value: method?.label },
      ...(cryptoTab || toCrypto ? [{ label: tc("network"), value: cryptoTab ? chain : method?.chain }] : []),
      ...(from.asset !== destAsset ? [{ label: tc("quote.rate"), value: rateLine(from.asset, destAsset, quote.rate) }] : []),
      { label: tc("quote.fee"), value: Number(quote.fee.amount) === 0 ? tc("quote.noFee") : format.money(quote.fee) },
      d.when === "later" ? { label: t("send.date"), value: scheduledDate } : { label: tc("quote.arrives"), value: quote.arrival },
      ...(d.reference ? [{ label: t("send.reference"), value: <span className="font-mono text-mono">{d.reference}</span> }] : []),
    ];
    body = (
      <>
        <Summary>{t.rich(d.when === "later" ? "send.summaryScheduled" : "send.summary", summaryValues)}</Summary>
        <Card className="p-4">
          <KeyValues items={items} />
        </Card>
        {sendM.isError && <Alert tone="negative" title={t("send.errorTitle")}>{errorMessage(sendM.error)}</Alert>}
        {needsApproval && required > 0 && (
          <Alert tone="info" title={t("send.approvalTitle", { count: required })}>
            {t("send.approvalBody", { rule: t("send.approvalRule", { limit: format.money(money(APPROVAL_LIMIT_USD, "USD")).replace(/[.,]00$/, "") }), names: orList })}
            {fromWallet && ` ${t("send.approvalThenSign")}`}
          </Alert>
        )}
        {recipient && !recipient.verified && !cryptoTab && <Alert tone="info" title={t("send.firstTime", { name: recipient.name })} />}
        {toCrypto && (
          <Alert tone="warning" title={t("send.cryptoTitle")}>
            <p>{t("send.cryptoBody")}</p>
            <div className="mt-2">
              <Checkbox checked={d.ack} onCheckedChange={(v) => update({ ack: v })} label={t("send.cryptoAck")} />
            </div>
          </Alert>
        )}
      </>
    );
    const verb = d.when === "later" ? t("send.scheduleAmount", { amount: format.money(sendMoney) }) : needsApproval ? t("send.sendForApproval") : t("send.sendAmount", { amount: format.money(sendMoney) });
    footer = (
      <Button
        variant="primary"
        size="lg"
        disabled={toCrypto && !d.ack}
        loading={sendM.isPending}
        // Wallet payments that need approval are signed after approval, so they're submitted as they are.
        onClick={() => (fromWallet ? (needsApproval ? submit() : go("sign")) : go("identity"))}
      >
        {verb}
      </Button>
    );
  } else if (d.stage === "identity") {
    title = t("send.confirmTitle");
    body = <ConfirmIdentity onConfirmed={submit} busy={sendM.isPending} />;
  } else if (d.stage === "sign" && sendMoney) {
    title = t("sign.title");
    body = (
      <SignWithWallet
        busy={sendM.isPending}
        onSigned={submit}
        onReject={() => go("review")}
        rows={[
          { label: t("sign.amount"), value: format.money(sendMoney) },
          { label: t("sign.network"), value: chain },
          {
            label: t("sign.to"),
            value: <span className="font-mono text-mono [overflow-wrap:anywhere]">{cryptoTab ? d.address : (method?.details.at(-1)?.value ?? method?.label)}</span>,
          },
          { label: t("sign.networkFee"), value: NETWORK_FEE[chain] ?? "—" },
        ]}
      />
    );
  } else if (d.stage === "result" && result) {
    const amount = format.money({ ...result.amount, amount: new Decimal(result.amount.amount).abs().toString() });
    const to = result.counterparty ?? toName;
    const rows = steps(result.timeline);
    // A wallet payment waiting for approval still needs its owner's signature afterwards.
    const signAt = rows.findIndex((_, i) => result.timeline[i]?.key === "approval");
    if (fromWallet && result.status === "pending_approval" && signAt >= 0) rows.splice(signAt + 1, 0, { state: "todo", title: t("send.signAfterApproval"), detail: undefined });
    const timeline = <Card className="p-5"><Timeline steps={rows} /></Card>;
    if (result.status === "failed") {
      body = (
        <>
          <ResultHeader tone="failed" title={t("send.failedTitle")}>
            {t("send.failedBody", { amount, to })}
          </ResultHeader>
          <Alert tone="negative" title={result.failureReason ?? t("send.failedTitle")}>
            <p>{t("send.failedWhat")}</p>
            {result.supportRef && (
              <p className="mt-1 text-text-muted">
                {t("send.supportRef")} <span className="font-mono text-mono text-text">{result.supportRef}</span>
              </p>
            )}
          </Alert>
          <Button
            variant="ghost"
            onClick={() => {
              close();
              openChat({ type: "transaction", id: result.id, title: t("send.failedTitle"), detail: `${amount} · ${to}` });
            }}
          >
            <MessageCircle strokeWidth={1.5} />
            {t("send.getHelp")}
          </Button>
        </>
      );
      footer = (
        <>
          <Button size="lg" onClick={close}>
            {tc("close")}
          </Button>
          <Button
            variant="primary"
            size="lg"
            onClick={() => {
              setResult(null);
              sendM.reset();
              update({ stage: "review" });
            }}
          >
            {tc("retry")}
          </Button>
        </>
      );
    } else {
      const pending = result.status === "pending_approval";
      const scheduled = result.status === "scheduled";
      const names = andList;
      body = (
        <>
          <ResultHeader tone={pending ? "pending" : "success"} title={t(pending ? "send.pendingTitle" : scheduled ? "send.scheduledTitle" : "send.sentTitle")}>
            {pending ? t(fromWallet ? "send.pendingWalletBody" : "send.pendingBody", { amount, to, names }) : scheduled ? t("send.scheduledBody", { amount, to, date: scheduledDate }) : t("send.sentBody", { amount, to })}
          </ResultHeader>
          {timeline}
        </>
      );
      footer = (
        <>
          <Button size="lg" asChild>
            <Link href={href(`/transactions/${result.id}`)} onClick={close}>
              {t("send.viewPayment")}
            </Link>
          </Button>
          <Button variant="primary" size="lg" onClick={close}>
            {tc("done")}
          </Button>
        </>
      );
    }
  }

  const step = loading ? 1 : STEP[d.stage];
  const backTo = back[d.stage];
  return (
    <FlowPanel
      open
      onOpenChange={(o) => !o && close()}
      title={title}
      step={step}
      steps={4}
      stepKey={d.stage}
      onBack={backTo && !sendM.isPending ? () => go(backTo) : undefined}
      footer={footer || undefined}
    >
      {body}
    </FlowPanel>
  );
}

/** When a recipient can be paid more than one way. */
function MethodPicker({ recipient, value, onChange }: { recipient: Recipient; value?: string; onChange: (id: string) => void }) {
  const t = useTranslations("move");
  return (
    <div className="grid gap-2 pt-2">
      <StepHeading>{t("send.payTo")}</StepHeading>
      <PickGroup
        label={t("send.payTo")}
        value={value ?? recipient.methods[0]?.id}
        onChange={onChange}
        options={recipient.methods.map((m) => ({ value: m.id, title: m.label, detail: m.chain ?? m.currency, end: isCrypto(m.currency) ? <Chip>{m.chain}</Chip> : undefined }))}
      />
    </div>
  );
}
