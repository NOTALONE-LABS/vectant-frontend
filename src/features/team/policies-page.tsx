"use client";

import { Plus, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { AmountInput } from "@/components/shared/amount-input";
import { PickGroup } from "@/components/shared/pick";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Checkbox, Switch } from "@/components/ui/controls";
import { Choice } from "@/features/settings/choice";
import { Dialog } from "@/components/ui/dialog";
import { Alert } from "@/components/ui/feedback";
import { EmptyState } from "@/components/ui/page";
import { Card, RowIcon, Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { useAccess } from "@/lib/access";
import { useErrorMessage } from "@/lib/api/errors";
import type { Role } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { useDeletePolicy, usePolicies, useSavePolicy } from "./api";
import type { Policy, PolicyKind } from "./model";

const APPROVER_ROLES: Role[] = ["owner", "admin", "finance"];
const KINDS: PolicyKind[] = ["payment_over", "crypto_withdrawal", "new_recipient"];
const hasThreshold = (kind: PolicyKind) => kind !== "new_recipient";

/** Turns a rule into one plain sentence. */
export function usePolicySentence() {
  const t = useTranslations("team");
  const format = useFormat();
  const list = new Intl.ListFormat(format.locale, { type: "disjunction" });
  return (p: Pick<Policy, "kind" | "threshold" | "approvals" | "approverRoles">) => {
    const roles = list.format(p.approverRoles.map((r) => t(`roleNames.${r}`)));
    const amount = p.threshold ? format.money(p.threshold) : "";
    const above = Boolean(p.threshold && Number(p.threshold.amount) > 0);
    return t(`policies.sentence.${p.kind}`, { amount, above: above ? "yes" : "no", count: p.approvals, roles });
  };
}

export function PoliciesPage() {
  const t = useTranslations("team");
  const { can } = useAccess();
  const { data, error, refetch } = usePolicies();
  const save = useSavePolicy();
  const sentence = usePolicySentence();
  const [editing, setEditing] = useState<Policy | "new">();
  const manage = can("team.manage");

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-[64ch] text-text-muted">{t("policies.intro")}</p>
        {manage && (
          <Button onClick={() => setEditing("new")}>
            <Plus strokeWidth={1.5} />
            {t("policies.add")}
          </Button>
        )}
      </div>

      <Card>
        {error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : !data ? (
          <div className="grid gap-4 p-6">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-5 w-2/3" />
          </div>
        ) : data.items.length === 0 ? (
          <EmptyState title={t("policies.emptyTitle")} body={t("policies.emptyBody")} />
        ) : (
          <ul>
            {data.items.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-4 first:border-t-0 md:flex-nowrap md:px-6">
                <RowIcon tone={p.enabled ? "accent" : "neutral"}>
                  <ShieldCheck strokeWidth={1.5} />
                </RowIcon>
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <p className={p.enabled ? "strong" : "strong text-text-muted"}>{sentence(p)}</p>
                  <p className="text-body-small text-text-muted">{p.enabled ? t(`policies.kinds.${p.kind}`) : t("policies.off")}</p>
                </div>
                {manage && (
                  <div className="ms-auto flex items-center gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setEditing(p)}>
                      {t("policies.edit")}
                    </Button>
                    <Switch
                      checked={p.enabled}
                      label={<span className="sr-only">{t("policies.enabled")}</span>}
                      onCheckedChange={(enabled) => save.mutate({ ...p, enabled }, { onSuccess: () => toast(enabled ? t("policies.turnedOn") : t("policies.turnedOff")) })}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Alert title={t("policies.alwaysTitle")}>{t("policies.alwaysBody")}</Alert>

      {editing && <PolicyDialog policy={editing === "new" ? undefined : editing} onClose={() => setEditing(undefined)} />}
    </>
  );
}

function PolicyDialog({ policy, onClose }: { policy?: Policy; onClose: () => void }) {
  const t = useTranslations("team");
  const errorMessage = useErrorMessage();
  const save = useSavePolicy();
  const remove = useDeletePolicy();
  const sentence = usePolicySentence();
  const [kind, setKind] = useState<PolicyKind>(policy?.kind ?? "payment_over");
  const [threshold, setThreshold] = useState(policy?.threshold?.amount ?? "10000");
  const [approvals, setApprovals] = useState(String(policy?.approvals ?? 1));
  const [roles, setRoles] = useState<Role[]>(policy?.approverRoles ?? ["owner", "finance"]);

  const draft = { kind, threshold: hasThreshold(kind) ? { amount: threshold || "0", asset: "USD" } : undefined, approvals: Number(approvals), approverRoles: roles };
  const done = (message: string) => () => {
    toast(message);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={policy ? t("policies.edit") : t("policies.add")} size="flow">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-6 pb-6 pt-4">
        {!policy && (
          <PickGroup label={t("policies.kind")} value={kind} onChange={setKind} options={KINDS.map((k) => ({ value: k, title: t(`policies.kinds.${k}`) }))} />
        )}
        {hasThreshold(kind) && (
          <AmountInput label={kind === "payment_over" ? t("policies.threshold") : t("policies.cryptoThreshold")} value={threshold} onChange={setThreshold} asset="USD" mark="US" hint={t("policies.thresholdHint")} />
        )}
        <div className="grid gap-2">
          <span className="strong text-body-small">{t("policies.approvals")}</span>
          <div>
            <Choice label={t("policies.approvals")} value={approvals} onChange={setApprovals} options={["1", "2", "3"].map((n) => ({ value: n, label: n }))} />
          </div>
        </div>
        <fieldset className="grid gap-2">
          <legend className="strong mb-2 text-body-small">{t("policies.approvers")}</legend>
          {APPROVER_ROLES.map((r) => (
            <Checkbox
              key={r}
              checked={roles.includes(r)}
              onCheckedChange={(on) => setRoles(on ? [...roles, r] : roles.filter((x) => x !== r))}
              label={t(`roleNames.${r}`)}
              hint={r === "admin" ? t("policies.adminHint") : undefined}
            />
          ))}
        </fieldset>
        {roles.length > 0 && (
          <div className="rounded-lg bg-surface-sunken p-4">
            <p className="text-caption text-text-muted">{t("policies.preview")}</p>
            <p className="strong mt-1">{sentence(draft)}</p>
          </div>
        )}
        {(save.isError || remove.isError) && <Alert tone="negative" title={errorMessage(save.error ?? remove.error)} />}
        <div className="grid gap-2">
          <Button
            variant="primary"
            size="lg"
            disabled={roles.length === 0}
            loading={save.isPending}
            onClick={() => save.mutate({ ...draft, id: policy?.id, enabled: policy?.enabled ?? true }, { onSuccess: done(t("policies.saved")) })}
          >
            {t("policies.save")}
          </Button>
          {policy && (
            <Button variant="ghost" className="!text-negative" loading={remove.isPending} onClick={() => remove.mutate(policy.id, { onSuccess: done(t("policies.removed")) })}>
              {t("policies.remove")}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
