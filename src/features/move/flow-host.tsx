"use client";

import { useEffect } from "react";
import { AddRecipientFlow } from "./add-recipient-flow";
import { ReceiveFlow } from "./receive-flow";
import { ScanFlow } from "./scan-flow";
import { SendFlow } from "./send-flow";
import { useMoveFlow, type MoveFlow } from "./store";
import { TransferFlow } from "./transfer-flow";

const DEEP_LINKS = ["send", "transfer", "convert", "receive", "scan"] as const;

/**
 * Renders whichever Move money flow is open. Mounted once in the app shell.
 * `#send`, `#transfer`, `#convert`, `#receive` and `#scan` open a flow directly,
 * which is how the desktop Scan to pay hand-off lands on the phone.
 */
export function MoveFlowHost() {
  const { flow, open } = useMoveFlow();

  useEffect(() => {
    const fromHash = () => {
      const kind = window.location.hash.slice(1) as (typeof DEEP_LINKS)[number];
      if (!DEEP_LINKS.includes(kind)) return;
      history.replaceState(null, "", window.location.pathname + window.location.search);
      open({ kind } as MoveFlow);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [open]);

  if (!flow) return null;
  // Keyed by kind so switching flows (e.g. Send to Add recipient) starts the new one fresh.
  switch (flow.kind) {
    case "send":
      return <SendFlow key={`send-${flow.recipientId ?? ""}`} flow={flow} />;
    case "transfer":
    case "convert":
      return <TransferFlow key={flow.kind} flow={flow} />;
    case "receive":
      return <ReceiveFlow key="receive" flow={flow} />;
    case "scan":
      return <ScanFlow key="scan" />;
    case "addRecipient":
      return <AddRecipientFlow key="addRecipient" flow={flow} />;
  }
}
