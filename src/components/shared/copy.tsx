"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { IconButton } from "@/components/ui/button";
import { Chip } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export function CopyButton({ value, label, size = "sm" }: { value: string; label: string; size?: "sm" | "md" }) {
  const t = useTranslations("common");
  const [done, setDone] = useState(false);
  return (
    <IconButton
      size={size}
      aria-label={t("copy", { label })}
      onClick={async () => {
        await navigator.clipboard?.writeText(value).catch(() => {});
        toast(t("copied", { label }));
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? <Check strokeWidth={1.5} /> : <Copy strokeWidth={1.5} />}
    </IconButton>
  );
}

/** Truncates in the middle: first 6 and last 4 characters. */
export const middle = (value: string, head = 6, tail = 4) => (value.length > head + tail + 1 ? `${value.slice(0, head)}…${value.slice(-tail)}` : value);

/** A crypto address is never shown without its network. */
export function AddressDisplay({ address, network, full, label }: { address: string; network: string; full?: boolean; label: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Tooltip label={address} side="top" disabled={full}>
        <span className={cn("min-w-0 font-mono text-mono", full ? "break-all" : "truncate")} aria-label={address}>
          {full ? address : middle(address)}
        </span>
      </Tooltip>
      <Chip>{network}</Chip>
      <CopyButton value={address} label={label} />
    </span>
  );
}

/** Label and value rows with copy buttons, for account details. */
export function DetailRows({ items }: { items: { label: string; value: string; copy?: boolean }[] }) {
  return (
    <dl className="grid">
      {items.map((d) => (
        <div key={d.label} className="flex min-h-[52px] items-center gap-3 border-t border-border py-2 first:border-t-0">
          <dt className="w-[40%] shrink-0 text-body-small text-text-muted">{d.label}</dt>
          <dd className={cn("min-w-0 flex-1 [overflow-wrap:anywhere]", d.copy && "font-mono text-mono")}>{d.value}</dd>
          {d.copy && <CopyButton value={d.value} label={d.label} />}
        </div>
      ))}
    </dl>
  );
}
