"use client";

import { Check, Smartphone, Snowflake } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { NotFoundState, ErrorState } from "@/components/shared/states";
import { TransactionRow } from "@/components/shared/transaction-row";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/dialog";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { Card, CardHeader, Chip, Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { useAccess } from "@/lib/access";
import { ApiError } from "@/lib/api/client";
import { useErrorMessage } from "@/lib/api/errors";
import { useMe, useTransactionList } from "@/lib/api/queries";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { useCard, useCardControl, useCardLimits, useFreezeCard } from "./api";
import { LimitFields, limitsProblem } from "./limits";
import { PayCardFace } from "./pay-card";
import { SecureDetails } from "./secure-details";
import { Spend } from "./spend";
import type { CardControlKey, PayCard } from "./types";

export function CardDetail({ cardId }: { cardId: string }) {
  const t = useTranslations("cards");
  const card = useCard(cardId);

  if (card.error) {
    const missing = card.error instanceof ApiError && (card.error.status === 404 || card.error.status === 403);
    return (
      <>
        <PageHeader title={t("title")} back={{ href: "/cards", label: t("title") }} />
        <Card>{missing ? <NotFoundState /> : <ErrorState error={card.error} onRetry={card.refetch} />}</Card>
      </>
    );
  }
  if (!card.data) {
    return (
      <div className="grid gap-6" aria-busy="true">
        <Skeleton className="h-[64px] w-[280px]" />
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
          <Skeleton className="aspect-[1.586] w-full !rounded-[14px]" />
          <Skeleton className="h-[280px] !rounded-xl" />
        </div>
      </div>
    );
  }
  return <Detail card={card.data} />;
}

function Detail({ card }: { card: PayCard }) {
  const t = useTranslations("cards");
  const format = useFormat();
  const { data: me } = useMe();
  const frozen = card.status === "frozen";
  const isHolder = me?.user.id === card.holder.id;

  return (
    <>
      <PageHeader
        title={card.label}
        back={{ href: "/cards", label: t("title") }}
        meta={
          frozen ? (
            <Chip variant="info" icon={<Snowflake strokeWidth={1.5} />}>{t("frozen")}</Chip>
          ) : (
            <Chip variant="positive" icon={<Check strokeWidth={1.5} />}>{t("active")}</Chip>
          )
        }
      />
      <p className="num -mt-4 text-text-muted">
        {card.holder.name} · {t(card.type)} · •••• {card.last4}
      </p>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        <div className="grid gap-5">
          <PayCardFace holder={card.holder.name} type={card.type} last4={card.last4} expiry={card.expiry} frozen={frozen} className="max-w-[400px]" />
          <Actions card={card} isHolder={isHolder} />
          {card.delivery && (
            <Alert tone="info" title={t("delivery.title")}>
              {t("delivery.body", { address: card.delivery.address, date: format.day(card.delivery.arrivesBy) })}
            </Alert>
          )}
          {card.can.reveal && <SecureDetails key={card.status} card={card} />}
        </div>
        <div className="grid gap-5">
          <Limits card={card} />
          <Controls card={card} />
        </div>
      </div>

      <Payments card={card} />
    </>
  );
}

function Actions({ card, isHolder }: { card: PayCard; isHolder: boolean }) {
  const t = useTranslations("cards");
  const errorMessage = useErrorMessage();
  const freeze = useFreezeCard();
  const frozen = card.status === "frozen";
  if (!card.can.freeze && !isHolder) return null;

  const toggle = () =>
    freeze.mutate(
      { id: card.id, frozen: !frozen },
      { onSuccess: () => toast(frozen ? t("unfrozenToast") : t("frozenToast")), onError: (e) => toast(errorMessage(e)) },
    );

  return (
    <div className="flex flex-wrap gap-2">
      {card.can.freeze && (
        <Button variant={frozen ? "primary" : "secondary"} loading={freeze.isPending} onClick={toggle}>
          <Snowflake strokeWidth={1.5} />
          {frozen ? t("unfreeze") : t("freeze")}
        </Button>
      )}
      {isHolder && !frozen && (
        <Button onClick={() => toast(t("phoneWalletSoon"))}>
          <Smartphone strokeWidth={1.5} />
          {t("phoneWallet")}
        </Button>
      )}
    </div>
  );
}

function Limits({ card }: { card: PayCard }) {
  const t = useTranslations("cards");
  const format = useFormat();
  const [editing, setEditing] = useState(false);
  const resets = new Intl.DateTimeFormat(format.locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(card.resetsOn));

  return (
    <Card className="grid gap-4 p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-h3">{t("limits.title")}</h2>
        {card.can.manage && (
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            {t("limits.edit")}
          </Button>
        )}
      </div>
      <Spend spent={card.spent} limit={card.monthlyLimit} />
      <KeyValues
        items={[
          { label: t("limits.monthly"), value: format.money(card.monthlyLimit) },
          { label: t("limits.perPayment"), value: format.money(card.perPaymentLimit) },
          { label: t("limits.resets"), value: resets },
          { label: t("fundedFrom"), value: `${card.funding.place} · ${card.funding.asset}` },
        ]}
      />
      {card.can.manage && (
        <Dialog open={editing} onOpenChange={setEditing} title={t("limits.editTitle")} size="flow">
          <EditLimits card={card} onDone={() => setEditing(false)} />
        </Dialog>
      )}
    </Card>
  );
}

function EditLimits({ card, onDone }: { card: PayCard; onDone: () => void }) {
  const t = useTranslations("cards");
  const errorMessage = useErrorMessage();
  const save = useCardLimits();
  const [monthly, setMonthly] = useState(card.monthlyLimit.amount);
  const [perPayment, setPerPayment] = useState(card.perPaymentLimit.amount);
  const invalid = limitsProblem(monthly, perPayment) !== null;

  return (
    <form
      className="grid grid-cols-[minmax(0,1fr)] gap-5 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (invalid) return;
        save.mutate(
          { id: card.id, monthly, perPayment },
          { onSuccess: () => { toast(t("limits.saved")); onDone(); }, onError: (err) => toast(errorMessage(err)) },
        );
      }}
    >
      <LimitFields monthly={monthly} perPayment={perPayment} onMonthly={setMonthly} onPerPayment={setPerPayment} />
      <p className="text-body-small text-text-muted">{t("limits.appliesNext")}</p>
      <Button type="submit" variant="primary" size="lg" disabled={invalid} loading={save.isPending}>
        {t("limits.save")}
      </Button>
    </form>
  );
}

const CONTROLS: CardControlKey[] = ["online", "abroad", "atm", "gambling"];

function Controls({ card }: { card: PayCard }) {
  const t = useTranslations("cards.controls");
  const errorMessage = useErrorMessage();
  const change = useCardControl();
  const byKey = new Map(card.controls.map((c) => [c.key, c]));

  return (
    <Card className="grid gap-1 p-5 md:p-6">
      <h2 className="mb-2 text-h3">{t("title")}</h2>
      {CONTROLS.map((key) => {
        const control = byKey.get(key);
        if (!control) return null;
        const pending = change.isPending && change.variables?.key === key;
        const on = pending ? change.variables!.on : control.on;
        const hint = control.locked ? t("lockedHint") : t(`${key}Hint`);
        if (!card.can.manage || control.locked) {
          // Read-only: the state as words, so nothing looks clickable that isn't.
          return (
            <div key={key} className="flex min-h-[44px] items-center gap-4 py-1">
              <span className="min-w-0 flex-1">
                <span className="strong block">{t(key)}</span>
                <span className="block text-body-small text-text-muted">{hint}</span>
              </span>
              <span className="text-body-small text-text-muted">{on ? t("on") : t("off")}</span>
            </div>
          );
        }
        return (
          <Switch
            key={key}
            checked={on}
            label={t(key)}
            hint={hint}
            onCheckedChange={(next) => change.mutate({ id: card.id, key, on: next }, { onError: (e) => toast(errorMessage(e)) })}
          />
        );
      })}
    </Card>
  );
}

function Payments({ card }: { card: PayCard }) {
  const t = useTranslations("cards");
  const tc = useTranslations("common");
  const href = useLocalePath();
  const { can } = useAccess();
  const payments = useTransactionList({ cardId: card.id, limit: 10 });

  return (
    <Card>
      <CardHeader title={t("payments.title")}>
        {can("payments.view") && (payments.data?.total ?? 0) > 0 && (
          <Button variant="ghost" size="sm" asChild>
            <Link href={href(`/payments?card=${card.id}`)}>{tc("seeAll")}</Link>
          </Button>
        )}
      </CardHeader>
      {payments.error ? (
        <ErrorState error={payments.error} onRetry={payments.refetch} />
      ) : !payments.data ? (
        <div className="grid gap-2 px-4 pb-4 md:px-6" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[56px]" />
          ))}
        </div>
      ) : payments.data.items.length === 0 ? (
        <EmptyState title={t("payments.emptyTitle")} body={t("payments.emptyBody")} />
      ) : (
        <div className="pb-2">
          {payments.data.items.map((tx) => (
            <TransactionRow key={tx.id} tx={tx} showAccount={false} />
          ))}
        </div>
      )}
    </Card>
  );
}
