"use client";

import { Snowflake } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { LogoLockup, LogoSymbol } from "@/components/brand/logo";
import { useMe } from "@/lib/api/queries";
import { cn } from "@/lib/utils";
import type { CardType } from "./types";

interface PayCardFaceProps {
  holder: string;
  type: CardType;
  last4: string;
  expiry: string;
  frozen?: boolean;
  /** Drop the shadow when the face sits inside a tile. */
  flat?: boolean;
  className?: string;
}

const faceChip = "inline-flex h-6 items-center gap-1 rounded-full border border-[rgb(255_255_255/0.24)] bg-[rgb(255_255_255/0.12)] px-2 text-caption text-brand-foreground [&_svg]:size-3";

/**
 * The card face. Numberless by design: the number, expiry and security code of a physical
 * card live on its back and in the secure area of the card page. It looks the same in both themes.
 */
export function PayCardFace({ holder, type, last4, expiry, frozen, flat, className }: PayCardFaceProps) {
  const t = useTranslations("cards");
  const { data: me } = useMe();
  const virtual = type === "virtual";

  let badge: ReactNode;
  if (frozen) {
    badge = (
      <span className={faceChip}>
        <Snowflake strokeWidth={1.5} aria-hidden="true" />
        {t("frozen")}
      </span>
    );
  } else if (virtual) {
    badge = <span className={faceChip}>{t("virtual")}</span>;
  } else {
    badge = <EmvChip />;
  }

  return (
    <div
      role="img"
      aria-label={t("faceLabel", { holder, type: t(type), last4 })}
      className={cn(
        "relative flex aspect-[1.586] w-full flex-col justify-between overflow-hidden rounded-[14px] p-[6.5%] text-brand-foreground",
        virtual ? "bg-brand-deep" : "bg-brand",
        virtual ? (flat ? "shadow-[inset_0_0_0_1px_var(--color-brand)]" : "shadow-[inset_0_0_0_1px_var(--color-brand),var(--shadow-md)]") : !flat && "shadow-md",
        frozen && "[filter:saturate(0.25)_brightness(0.92)]",
        className,
      )}
    >
      <LogoSymbol className={cn("pointer-events-none absolute -bottom-[34%] -end-[9%] aspect-square h-[150%] w-auto", virtual ? "text-brand opacity-70" : "text-brand-deep opacity-55")} />
      <div className="relative flex items-start justify-between gap-3">
        <LogoLockup className="h-[18px] w-auto" />
        {badge}
      </div>
      <div className="relative flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-[550] leading-[18px] tracking-[0.01em]">{holder}</p>
          <p className="num truncate text-[11px] leading-[14px] text-brand-muted">{virtual ? `•••• ${last4} · ${expiry}` : me?.business.name}</p>
        </div>
        <span className="grid h-[32px] w-[52px] shrink-0 place-items-center rounded-xs border border-dashed border-brand-muted text-center text-[9px] leading-[10px] text-brand-muted">
          {t("schemeMark")}
        </span>
      </div>
    </div>
  );
}

/** The chip outline on physical cards. */
function EmvChip() {
  const line = "var(--color-brand-muted)";
  return (
    <span
      aria-hidden="true"
      className="h-[28px] w-[38px] rounded-[5px] border-[1.5px] border-brand-muted opacity-90"
      style={{
        background: `linear-gradient(${line}, ${line}) 50% 50% / 100% 1.5px no-repeat, linear-gradient(${line}, ${line}) 33% 50% / 1.5px 100% no-repeat, linear-gradient(${line}, ${line}) 67% 50% / 1.5px 100% no-repeat`,
      }}
    />
  );
}
