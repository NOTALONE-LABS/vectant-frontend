"use client";

import { useEffect } from "react";
import { useTranslations } from "use-intl";
import { toast } from "@/components/ui/toast";
import { useMoveFlow } from "./store";

/** Renders whichever Move money flow is open. Mounted once in the app shell. */
export function MoveFlowHost() {
  const t = useTranslations("common");
  const { flow, close } = useMoveFlow();
  useEffect(() => {
    if (flow) {
      toast(t("comingSoon"));
      close();
    }
  }, [flow, close, t]);
  return null;
}
