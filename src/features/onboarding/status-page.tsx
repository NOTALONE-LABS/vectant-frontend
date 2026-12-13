"use client";

import { Check, FileText, Fingerprint } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { ResultMark } from "@/components/shared/result";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Timeline, type TimelineState } from "@/components/ui/feedback";
import { Card, Chip, RowIcon, Skeleton } from "@/components/ui/primitives";
import type { Verification } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { useLocalePath } from "@/lib/i18n/navigation";
import { useAnswerRequirement, useVerificationStatus } from "./api";
import type { Requirement } from "./types";

const TONE: Record<Verification, "success" | "pending" | "failed"> = {
  approved: "success",
  in_review: "pending",
  action_required: "pending",
  not_started: "pending",
  rejected: "failed",
};

/** Where the business verification stands, and the one next step. */
export function VerificationStatusPage() {
  const t = useTranslations("onboarding.status");
  const format = useFormat();
  const href = useLocalePath();
  const { data, error, refetch } = useVerificationStatus();

  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) {
    return (
      <div className="mx-auto grid max-w-reading gap-6" aria-busy="true">
        <Skeleton className="size-16 !rounded-full" />
        <Skeleton className="h-8 w-[320px] max-w-full" />
        <Skeleton className="h-[200px] w-full !rounded-xl" />
      </div>
    );
  }

  const v = data.verification;
  const submitted = data.submittedAt ? format.day(data.submittedAt) : "";
  const steps: { state: TimelineState; title: string; detail?: string }[] = [
    { state: v === "not_started" ? "now" : "done", title: t("timeline.submitted"), detail: submitted || undefined },
    {
      state: v === "not_started" ? "todo" : v === "in_review" ? "now" : v === "action_required" ? "fail" : "done",
      title: v === "action_required" ? t("timeline.moreNeeded") : t("timeline.review"),
      detail: v === "in_review" ? t("timeline.reviewDetail") : undefined,
    },
    { state: v === "approved" ? "done" : v === "rejected" ? "fail" : "todo", title: t("timeline.decision") },
  ];

  return (
    <div className="mx-auto grid max-w-reading gap-8 animate-rise">
      <div className="grid justify-items-start gap-4">
        <ResultMark tone={TONE[v]} />
        <div className="grid gap-2">
          <h1 className="text-h1">{t(`title.${v}`)}</h1>
          <p className="text-text-muted">{v === "rejected" ? data.reason : t(`body.${v}`, { date: submitted })}</p>
        </div>
      </div>

      {v === "action_required" && data.requirements.length > 0 && (
        <Card>
          <ul>
            {data.requirements.map((r) => (
              <RequirementRow key={r.id} requirement={r} />
            ))}
          </ul>
        </Card>
      )}

      <Card className="p-5 md:p-6">
        <Timeline steps={steps} />
      </Card>

      <div className="flex flex-wrap gap-2">
        {v === "not_started" ? (
          <Button asChild variant="primary" size="lg">
            <Link href={href("/onboarding")}>{t("actions.start")}</Link>
          </Button>
        ) : v === "rejected" ? (
          <>
            <Button asChild variant="primary" size="lg">
              <Link href={href("/help")}>{t("actions.talk")}</Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link href={href("/home")}>{t("actions.home")}</Link>
            </Button>
          </>
        ) : (
          <Button asChild variant={v === "action_required" ? "secondary" : "primary"} size="lg">
            <Link href={href("/home")}>{v === "in_review" ? t("actions.lookAround") : t("actions.home")}</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function RequirementRow({ requirement }: { requirement: Requirement }) {
  const t = useTranslations("onboarding.status");
  const answer = useAnswerRequirement();
  const input = useRef<HTMLInputElement>(null);
  const [sent, setSent] = useState(false);
  const isDocument = requirement.id === "rq_address";
  const send = () => answer.mutate(requirement.id, { onSuccess: () => setSent(true) });

  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-4 first:border-t-0 md:px-5">
      <RowIcon tone="accent">{isDocument ? <FileText strokeWidth={1.5} /> : <Fingerprint strokeWidth={1.5} />}</RowIcon>
      <span className="min-w-0 flex-1 basis-[240px]">
        <span className="strong block">{requirement.title}</span>
        <span className="block text-body-small text-text-muted">{requirement.detail}</span>
      </span>
      {sent ? (
        <Chip variant="info" icon={<Check strokeWidth={2} />}>{t("sent")}</Chip>
      ) : isDocument ? (
        <>
          <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => e.target.files?.[0] && send()} />
          <Button loading={answer.isPending} onClick={() => input.current?.click()}>
            {t("actions.upload")}
          </Button>
        </>
      ) : (
        <Button loading={answer.isPending} onClick={send}>
          {t("actions.startCheck")}
        </Button>
      )}
    </li>
  );
}
