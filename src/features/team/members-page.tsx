"use client";

import { ChevronRight, Clock, PauseCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { FilterSelect, TextField } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/page";
import { Avatar, Card, Chip, Skeleton } from "@/components/ui/primitives";
import { useMe, useMembers } from "@/lib/api/queries";
import type { Member, Role } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { initials } from "@/lib/utils";
import { MemberDialog } from "./member-dialog";
import { ROLES } from "./model";

export function MembersPage() {
  const t = useTranslations("team");
  const tc = useTranslations("common");
  const { data, error, refetch } = useMembers();
  const { data: me } = useMe();
  const [q, setQ] = useState("");
  const [role, setRole] = useState<"" | Role>("");
  const [openId, setOpenId] = useState<string>();

  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data?.items ?? []).filter((m) => (!role || m.role === role) && (!needle || `${m.name} ${m.email}`.toLowerCase().includes(needle)));
  }, [data, q, role]);
  const open = data?.items.find((m) => m.id === openId);
  const active = data?.items.filter((m) => m.status === "active").length ?? 0;
  const invited = data?.items.filter((m) => m.status === "invited").length ?? 0;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <TextField
          label={tc("search")}
          placeholder={t("members.search")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-[200px] flex-1 md:max-w-[320px] [&>label]:sr-only"
        />
        <FilterSelect
          label={t("members.roleFilter")}
          value={role}
          onChange={(e) => setRole(e.target.value as Role | "")}
          options={[{ value: "", label: t("members.allRoles") }, ...ROLES.map((r) => ({ value: r, label: t(`roleNames.${r}`) }))]}
        />
        {data && <p className="num ms-auto text-body-small text-text-muted">{t("members.count", { active, invited })}</p>}
      </div>

      <Card>
        {error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : !data ? (
          <div aria-busy="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex min-h-16 items-center gap-3 border-t border-border px-4 py-3 first:border-t-0 md:px-6">
                <Skeleton className="size-10 !rounded-full" />
                <span className="grid flex-1 gap-1.5">
                  <Skeleton className="h-4 w-[160px]" />
                  <Skeleton className="h-[14px] w-[208px] max-w-full" />
                </span>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState title={tc("noResults")} />
        ) : (
          <ul>
            {items.map((m) => (
              <li key={m.id} className="border-t border-border first:border-t-0">
                <MemberRow member={m} isYou={m.id === me?.user.id} onOpen={() => setOpenId(m.id)} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      {open && <MemberDialog member={open} isYou={open.id === me?.user.id} onClose={() => setOpenId(undefined)} />}
    </>
  );
}

function MemberRow({ member, isYou, onOpen }: { member: Member; isYou: boolean; onOpen: () => void }) {
  const t = useTranslations("team");
  const format = useFormat();
  return (
    <button onClick={onOpen} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-start transition-colors duration-fast hover:bg-surface-sunken md:px-6">
      <Avatar className="size-10 text-[13px]">{initials(member.name)}</Avatar>
      <span className="grid min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-2">
          <span className="strong truncate">{member.name}</span>
          {isYou && <span className="shrink-0 text-body-small text-text-muted">{t("members.you")}</span>}
        </span>
        <span className="truncate text-body-small text-text-muted">{member.email}</span>
      </span>
      <span className="hidden w-[160px] shrink-0 text-body-small text-text-muted lg:block">
        {member.status === "invited" ? t("members.invitedOn", { date: format.day(member.joinedAt) }) : member.lastActiveAt ? t("members.lastActive", { when: format.when(member.lastActiveAt) }) : null}
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {member.status === "invited" && <Chip variant="info" icon={<Clock strokeWidth={1.5} />}>{t("status.invited")}</Chip>}
        {member.status === "suspended" && <Chip variant="warning" icon={<PauseCircle strokeWidth={1.5} />}>{t("status.suspended")}</Chip>}
        <Chip>{t(`roleNames.${member.role}`)}</Chip>
      </span>
      <ChevronRight className="size-4 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}
