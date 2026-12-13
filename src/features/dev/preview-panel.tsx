"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FlaskConical } from "lucide-react";
import { useTranslations } from "use-intl";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { SelectField } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import type { Role, Verification } from "@/lib/api/types";

interface Scenario {
  userId: string;
  verification: Verification;
  failNextPayment: boolean;
  empty: boolean;
  members: { id: string; name: string; role: Role }[];
}

import { MOCKING } from "@/lib/api/mocking";

/** Switch role and scenario while the app runs on sample data. Not shown against a real API. */
export function PreviewPanel() {
  const t = useTranslations("dev");
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ["dev", "scenario"], queryFn: () => api.get<Scenario>("/dev/scenario"), enabled: MOCKING });
  if (!MOCKING || !data) return null;

  const update = async (patch: Partial<Scenario>) => {
    await api.post("/dev/scenario", patch);
    await queryClient.invalidateQueries();
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          aria-label={t("title")}
          className="fixed bottom-[calc(var(--layout-tabbar)+env(safe-area-inset-bottom,0px)+12px)] end-3 z-sticky grid size-10 place-items-center rounded-full border border-border bg-surface-raised text-text-muted shadow-md hover:text-text md:bottom-3"
        >
          <FlaskConical className="size-5" strokeWidth={1.5} />
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" className="grid w-[300px] gap-4 p-4">
        <div>
          <p className="strong">{t("title")}</p>
          <p className="text-body-small text-text-muted">{t("intro")}</p>
        </div>
        <SelectField
          label={t("viewAs")}
          value={data.userId}
          onChange={(e) => update({ userId: e.target.value })}
          options={data.members.map((m) => ({ value: m.id, label: `${m.name} · ${m.role}` }))}
        />
        <SelectField
          label={t("verification")}
          value={data.verification}
          onChange={(e) => update({ verification: e.target.value as Verification })}
          options={(["approved", "in_review", "action_required", "rejected", "not_started"] as const).map((v) => ({ value: v, label: t(v) }))}
        />
        <Switch label={t("failNext")} checked={data.failNextPayment} onCheckedChange={(v) => update({ failNextPayment: v })} />
        <Switch label={t("empty")} checked={data.empty} onCheckedChange={(v) => update({ empty: v })} />
        <Button
          size="sm"
          onClick={async () => {
            await api.post("/dev/reset");
            await queryClient.invalidateQueries();
            toast(t("resetDone"));
          }}
        >
          {t("reset")}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
