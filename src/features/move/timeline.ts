"use client";

import { useTranslations } from "use-intl";
import type { TimelineStep } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";

/** Turns the API's timeline into rows for <Timeline>: a label per step, then who and when. */
export function useTimelineSteps() {
  const t = useTranslations("common.timeline");
  const format = useFormat();
  return (steps: TimelineStep[]) =>
    steps.map((s) => ({
      state: s.state,
      title: t(s.key),
      detail: [s.detail, s.at && format.when(s.at)].filter(Boolean).join(" · ") || undefined,
    }));
}
