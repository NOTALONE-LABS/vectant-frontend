"use client";

import { useState } from "react";
import { useTranslations } from "use-intl";
import { AmountInput } from "@/components/shared/amount-input";
import { ConfirmIdentity } from "@/components/shared/confirm-identity";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { SelectField } from "@/components/ui/field";
import { Avatar } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { useAccess } from "@/lib/access";
import { useErrorMessage } from "@/lib/api/errors";
import type { Member, Role } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { initials } from "@/lib/utils";
import { useRemoveMember, useResendInvite, useUpdateMember } from "./api";
import { ROLES, SENDS_MONEY } from "./model";

type Mode = "view" | "confirmSave" | "remove" | "confirmRemove";

/** Member detail: role, per-payment limit, suspend, remove. Owners and you can't be changed here. */
export function MemberDialog({ member, isYou, onClose }: { member: Member; isYou: boolean; onClose: () => void }) {
  const t = useTranslations("team");
  const tc = useTranslations("common");
  const format = useFormat();
  const errorMessage = useErrorMessage();
  const { can } = useAccess();
  const update = useUpdateMember();
  const remove = useRemoveMember();
  const resend = useResendInvite();
  const [mode, setMode] = useState<Mode>("view");
  const [role, setRole] = useState<Role>(member.role);
  const [limit, setLimit] = useState(member.limits.perPayment?.amount ?? "");

  const editable = can("team.manage") && member.role !== "owner" && !isYou;
  const limitApplies = SENDS_MONEY.includes(role);
  const currentLimit = member.limits.perPayment?.amount ?? "";
  const nextLimit = limitApplies ? limit : "";
  const dirty = role !== member.role || (limitApplies && nextLimit !== currentLimit);
  const invited = member.status === "invited";

  const save = () =>
    update.mutate(
      { id: member.id, role: role !== member.role ? role : undefined, perPayment: nextLimit !== currentLimit ? nextLimit || null : undefined },
      {
        onSuccess: () => {
          toast(t("member.saved", { name: member.name }));
          onClose();
        },
        onError: () => setMode("view"),
      },
    );
  const doRemove = () =>
    remove.mutate(member.id, {
      onSuccess: () => {
        toast(invited ? t("member.inviteCancelled", { email: member.email }) : t("member.removed", { name: member.name }));
        onClose();
      },
      onError: () => setMode("remove"),
    });
  const toggleSuspend = () =>
    update.mutate(
      { id: member.id, status: member.status === "suspended" ? "active" : "suspended" },
      { onSuccess: () => toast(member.status === "suspended" ? t("member.reactivated", { name: member.name }) : t("member.suspended", { name: member.name })) },
    );

  const title = mode === "remove" || mode === "confirmRemove" ? (invited ? t("member.cancelInvite") : t("member.remove")) : member.name;
  const back = mode === "confirmSave" ? () => setMode("view") : mode === "remove" ? () => setMode("view") : mode === "confirmRemove" ? () => setMode("remove") : undefined;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={title} onBack={back}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-6 pb-6 pt-4">
        {mode === "view" && (
          <>
            <div className="flex items-center gap-3">
              <Avatar className="size-12 text-[15px]">{initials(member.name)}</Avatar>
              <div className="grid min-w-0">
                <span className="strong truncate">{member.name}</span>
                <span className="truncate text-body-small text-text-muted">{member.email}</span>
              </div>
            </div>

            {editable && !invited ? (
              <>
                <SelectField
                  label={t("member.role")}
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  options={ROLES.filter((r) => r !== "owner").map((r) => ({ value: r, label: t(`roleNames.${r}`) }))}
                  hint={t(`roleDescriptions.${role}`)}
                />
                {limitApplies && <AmountInput label={t("invite.limit")} value={limit} onChange={setLimit} asset="USD" mark="US" hint={t("invite.limitHint")} />}
              </>
            ) : (
              <KeyValues
                items={[
                  { label: t("member.role"), value: t(`roleNames.${member.role}`) },
                  ...(SENDS_MONEY.includes(member.role) || member.limits.perPayment
                    ? [{ label: t("invite.limit"), value: member.limits.perPayment ? format.money(member.limits.perPayment) : t("member.noLimit") }]
                    : []),
                ]}
              />
            )}

            <KeyValues
              items={[
                { label: t("member.status"), value: t(`status.${member.status}`) },
                { label: invited ? t("member.invited") : t("member.joined"), value: format.day(member.joinedAt) },
                ...(member.lastActiveAt ? [{ label: t("member.lastActive"), value: format.when(member.lastActiveAt) }] : []),
              ]}
            />

            {member.role === "owner" && <Alert title={t("member.ownerNote")} />}
            {isYou && member.role !== "owner" && <Alert title={t("member.selfNote")} />}
            {update.isError && <Alert tone="negative" title={errorMessage(update.error)} />}

            {editable && (
              <div className="grid gap-2">
                {dirty && (
                  <Button variant="primary" size="lg" onClick={() => setMode("confirmSave")}>
                    {t("member.saveChanges")}
                  </Button>
                )}
                {invited && (
                  <Button loading={resend.isPending} onClick={() => resend.mutate(member.id, { onSuccess: () => toast(t("member.resent", { email: member.email })) })}>
                    {t("member.resend")}
                  </Button>
                )}
                {!invited && (
                  <Button loading={update.isPending && !dirty} onClick={toggleSuspend}>
                    {member.status === "suspended" ? t("member.reactivate") : t("member.suspend")}
                  </Button>
                )}
                <Button variant="ghost" className="!text-negative" onClick={() => setMode("remove")}>
                  {invited ? t("member.cancelInvite") : t("member.remove")}
                </Button>
              </div>
            )}
            {!editable && (
              <Button variant="primary" size="lg" onClick={onClose}>
                {tc("done")}
              </Button>
            )}
          </>
        )}

        {mode === "confirmSave" && <ConfirmIdentity busy={update.isPending} onConfirmed={save} />}

        {mode === "remove" && (
          <>
            <p>{invited ? t("member.cancelInviteBody", { email: member.email }) : t("member.removeBody", { name: member.name })}</p>
            {remove.isError && <Alert tone="negative" title={errorMessage(remove.error)} />}
            <div className="grid gap-2">
              <Button variant="destructive" size="lg" onClick={() => setMode("confirmRemove")}>
                {invited ? t("member.cancelInvite") : t("member.remove")}
              </Button>
              <Button variant="ghost" onClick={() => setMode("view")}>
                {tc("cancel")}
              </Button>
            </div>
          </>
        )}

        {mode === "confirmRemove" && <ConfirmIdentity busy={remove.isPending} onConfirmed={doRemove} />}
      </div>
    </Dialog>
  );
}
