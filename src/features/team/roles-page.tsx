"use client";

import { Check, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert } from "@/components/ui/feedback";
import { TextField } from "@/components/ui/field";
import { Card, CardHeader, Chip, Skeleton, interactiveCard } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { useAccess } from "@/lib/access";
import { useErrorMessage } from "@/lib/api/errors";
import type { Permission } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { useCreateRole, useDeleteRole, useRoles } from "./api";
import { ABILITIES, AREAS, MATRIX, type RoleInfo } from "./model";

/** Preset roles, what each can do, and custom roles built from the same matrix. */
export function RolesPage() {
  const t = useTranslations("team");
  const { can } = useAccess();
  const { data, error, refetch } = useRoles();
  const [selected, setSelected] = useState("finance");
  const [creating, setCreating] = useState(false);
  const remove = useDeleteRole();
  const role = data?.items.find((r) => r.id === selected) ?? data?.items[0];

  if (error) return <Card><ErrorState error={error} onRetry={refetch} /></Card>;

  return (
    <>
      <p className="max-w-[64ch] text-text-muted">{t("roles.intro")}</p>
      <div role="radiogroup" aria-label={t("tabs.roles")} className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
        {!data
          ? [0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-[112px] !rounded-xl" />)
          : data.items.map((r) => (
              <button
                key={r.id}
                role="radio"
                aria-checked={r.id === role?.id}
                onClick={() => setSelected(r.id)}
                className={cn(interactiveCard, "grid content-start gap-1.5 p-4", r.id === role?.id && "border-accent shadow-[0_0_0_1px_var(--color-accent)] hover:border-accent")}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="strong truncate">{r.role ? t(`roleNames.${r.role}`) : r.name}</span>
                  {!r.role && <Chip variant="accent">{t("roles.custom")}</Chip>}
                </span>
                <span className="line-clamp-2 text-body-small text-text-muted">{r.role ? t(`roleDescriptions.${r.role}`) : r.description || t("roles.noDescription")}</span>
                <span className="num mt-1 text-caption text-text-muted">{t("roles.memberCount", { count: r.members })}</span>
              </button>
            ))}
        {can("team.manage") && data && (
          <button onClick={() => setCreating(true)} className="grid min-h-[112px] place-items-center gap-1 rounded-xl border border-dashed border-border-strong p-4 font-medium text-text-muted transition-colors duration-fast hover:border-accent hover:text-accent-text">
            <span className="flex items-center gap-2">
              <Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />
              {t("roles.create")}
            </span>
          </button>
        )}
      </div>

      {role && (
        <Card>
          <CardHeader title={t("roles.matrixTitle", { role: role.role ? t(`roleNames.${role.role}`) : role.name })}>
            {!role.role && can("team.manage") && (
              <Button
                size="sm"
                variant="ghost"
                className="!text-negative"
                loading={remove.isPending}
                onClick={() =>
                  remove.mutate(role.id, {
                    onSuccess: () => {
                      toast(t("roles.deleted", { name: role.name }));
                      setSelected("finance");
                    },
                  })
                }
              >
                {t("roles.delete")}
              </Button>
            )}
          </CardHeader>
          <Matrix permissions={role.permissions} />
          {role.role === "owner" && <p className="px-4 pb-5 text-body-small text-text-muted md:px-6">{t("roles.ownerNote")}</p>}
        </Card>
      )}

      {creating && <CreateRoleDialog onClose={() => setCreating(false)} onCreated={(r) => setSelected(r.id)} />}
    </>
  );
}

/** Areas down the side, view / initiate / approve / manage across. Editable when `onToggle` is given. */
function Matrix({ permissions, onToggle }: { permissions: Permission[]; onToggle?: (p: Permission) => void }) {
  const t = useTranslations("team");
  return (
    <div className="overflow-x-auto pb-2">
      <table className="w-full min-w-[440px] border-collapse text-body-small">
        <thead>
          <tr className="text-start text-text-muted">
            <th scope="col" className="px-4 py-2 text-start font-medium md:px-6">{t("roles.area")}</th>
            {ABILITIES.map((a) => (
              <th key={a} scope="col" className="w-[88px] px-2 py-2 text-center font-medium">{t(`abilities.${a}`)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {AREAS.map((area) => (
            <tr key={area} className="border-t border-border">
              <th scope="row" className="px-4 py-3 text-start font-medium md:px-6">{t(`areas.${area}`)}</th>
              {ABILITIES.map((ability) => {
                const permission = MATRIX[area][ability];
                const on = permission ? permissions.includes(permission) : false;
                const label = `${t(`areas.${area}`)}: ${t(`abilities.${ability}`)}`;
                return (
                  <td key={ability} className="px-2 py-2 text-center">
                    {!permission ? (
                      <span className="text-text-disabled" aria-label={`${label} — ${t("roles.notApplicable")}`}>·</span>
                    ) : onToggle ? (
                      <input type="checkbox" checked={on} onChange={() => onToggle(permission)} aria-label={label} className="size-[18px] accent-[var(--color-accent)]" />
                    ) : on ? (
                      <Check className="mx-auto size-4 text-positive" strokeWidth={2} aria-label={`${label} — ${t("roles.allowed")}`} />
                    ) : (
                      <Minus className="mx-auto size-4 text-text-disabled" strokeWidth={1.5} aria-label={`${label} — ${t("roles.notAllowed")}`} />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CreateRoleDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (role: RoleInfo) => void }) {
  const t = useTranslations("team");
  const errorMessage = useErrorMessage();
  const create = useCreateRole();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [permissions, setPermissions] = useState<Permission[]>(["accounts.view", "payments.view"]);

  const toggle = (p: Permission) => {
    // Doing anything in an area needs seeing it, so "view" follows the others.
    const area = p.split(".")[0];
    const view = `${area}.view` as Permission;
    if (permissions.includes(p)) {
      setPermissions(p === view ? permissions.filter((x) => !x.startsWith(`${area}.`)) : permissions.filter((x) => x !== p));
    } else {
      setPermissions([...new Set([...permissions, p, view])]);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={t("roles.create")} size="flow">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-6 pb-6 pt-4">
        <TextField label={t("roles.name")} value={name} onChange={(e) => setName(e.target.value)} autoFocus maxLength={40} />
        <TextField label={t("roles.description")} optional={t("roles.optional")} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={120} />
        <div className="-mx-6 border-y border-border">
          <Matrix permissions={permissions} onToggle={toggle} />
        </div>
        <Alert title={t("roles.customNote")} />
        {create.isError && <Alert tone="negative" title={errorMessage(create.error)} />}
        <Button
          variant="primary"
          size="lg"
          disabled={!name.trim() || permissions.length === 0}
          loading={create.isPending}
          onClick={() =>
            create.mutate(
              { name, description, permissions },
              {
                onSuccess: (role) => {
                  toast(t("roles.created", { name: role.name }));
                  onCreated(role);
                  onClose();
                },
              },
            )
          }
        >
          {t("roles.save")}
        </Button>
      </div>
    </Dialog>
  );
}
