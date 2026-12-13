"use client";

import Decimal from "decimal.js";
import jsQR from "jsqr";
import { ImageUp, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "use-intl";
import { amountValid } from "@/components/shared/amount-input";
import { ConfirmIdentity } from "@/components/shared/confirm-identity";
import { FlowPanel } from "@/components/shared/flow-panel";
import { QrCode } from "@/components/shared/qr-code";
import { QuoteSummary } from "@/components/shared/quote-summary";
import { ResultHeader } from "@/components/shared/result";
import { Button } from "@/components/ui/button";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { Avatar, Card } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api/client";
import { useErrorMessage } from "@/lib/api/errors";
import { MOCKING } from "@/lib/api/mocking";
import { useHoldings, useQuote } from "@/lib/api/queries";
import type { Transaction } from "@/lib/api/types";
import { useFormat } from "@/lib/i18n/format";
import { canConvert, money } from "@/lib/money";
import { useMediaQuery } from "@/lib/use-media-query";
import { initials } from "@/lib/utils";
import { SAMPLE_CODE, useResolveCode, usePayCode, type MerchantCode } from "./api";
import { AmountField, HoldingGroups, labelOf, RateDivider, SourceRow, StepHeading, Summary, useFeeRate, useRateLine } from "./parts";
import { NETWORK_FEE, SignWithWallet } from "./sign-with-wallet";
import { useMoveFlow } from "./store";

type Stage = "scan" | "pay" | "from" | "review" | "identity" | "sign" | "result";
const STEP: Record<Stage, number | undefined> = { scan: 1, pay: 2, from: 2, review: 3, identity: 4, sign: 4, result: undefined };

/* ------------------------------------------------------------------ decoding */

type Detector = { detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]> };
const nativeDetector = (): Detector | null => {
  const Ctor = (globalThis as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
  try {
    return Ctor ? new Ctor({ formats: ["qr_code"] }) : null;
  } catch {
    return null;
  }
};

/** Reads a QR code from an image or a video frame: the browser's detector where there is one, jsQR otherwise. */
async function decode(source: HTMLVideoElement | ImageBitmap, canvas: HTMLCanvasElement, detector: Detector | null) {
  if (detector) {
    const found = await detector.detect(source).catch(() => []);
    if (found[0]?.rawValue) return found[0].rawValue;
  }
  const w = source instanceof HTMLVideoElement ? source.videoWidth : source.width;
  const h = source instanceof HTMLVideoElement ? source.videoHeight : source.height;
  if (!w || !h) return null;
  // Large photos are scaled down: jsQR is quick on ~1000 px and slow beyond.
  const scale = Math.min(1, 1000 / Math.max(w, h));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(img.data, img.width, img.height)?.data ?? null;
}

/** The live camera with a framing guide. Calls `onCode` once, with the first code it reads. */
function Camera({ onCode }: { onCode: (payload: string) => void }) {
  const t = useTranslations("move.scan");
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"starting" | "live" | "blocked">("starting");
  const done = useRef(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const detector = nativeDetector();

    const loop = async () => {
      if (stopped || done.current || !video.current || !canvas.current) return;
      const payload = await decode(video.current, canvas.current, detector);
      if (payload && !done.current) {
        done.current = true;
        onCode(payload);
        return;
      }
      timer = setTimeout(loop, 250);
    };

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (stopped || !video.current) return stream.getTracks().forEach((x) => x.stop());
        video.current.srcObject = stream;
        await video.current.play();
        setState("live");
        loop();
      } catch {
        if (!stopped) setState("blocked");
      }
    })();

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((x) => x.stop());
    };
  }, [onCode]);

  if (state === "blocked") {
    return (
      <Alert tone="warning" title={t("cameraBlockedTitle")}>
        {t("cameraBlockedBody")}
      </Alert>
    );
  }
  return (
    <div className="grid gap-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#0b0f14]">
        <video ref={video} muted playsInline className="size-full object-cover" aria-label={t("cameraHint")} />
        <span aria-hidden="true" className="pointer-events-none absolute inset-[18%] rounded-xl border-2 border-white/80 shadow-[0_0_0_999px_rgba(0,0,0,0.35)]" />
        {state === "starting" && <p className="absolute inset-x-0 bottom-4 text-center text-body-small text-white">{t("starting")}</p>}
      </div>
      <p className="text-center text-body-small text-text-muted">{t("cameraHint")}</p>
      <canvas ref={canvas} hidden />
    </div>
  );
}

/* ------------------------------------------------------------------ the flow */

export function ScanFlow() {
  const t = useTranslations("move");
  const tc = useTranslations("common");
  const format = useFormat();
  const locale = useLocale();
  const rateLine = useRateLine();
  const feeRate = useFeeRate();
  const errorMessage = useErrorMessage();
  const { close } = useMoveFlow();
  const desktop = useMediaQuery("(min-width: 768px) and (pointer: fine)");

  const [stage, setStage] = useState<Stage>("scan");
  const [payload, setPayload] = useState("");
  const [code, setCode] = useState<MerchantCode | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [fromId, setFromId] = useState<string>();
  const [result, setResult] = useState<Transaction | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadCanvas = useRef<HTMLCanvasElement>(null);

  const resolve = useResolveCode();
  const pay = usePayCode();
  const holdingsQ = useHoldings();
  const holdings = useMemo(() => holdingsQ.data?.items ?? [], [holdingsQ.data]);

  const sources = code ? holdings.filter((h) => Number(h.balance.amount) > 0 && (h.asset === code.currency || canConvert(h.asset, code.currency).allowed)) : [];
  const from = sources.find((h) => h.id === fromId) ?? sources.find((h) => h.asset === code?.currency) ?? sources.find((h) => h.asset === "USD") ?? sources[0];
  const owed = code?.amount ?? amount;
  const quoteQ = useQuote(code && from && Number(owed) > 0 ? { from: from.asset, to: code.currency, amount: owed, side: "receive", route: "external" } : null);
  const quote = quoteQ.data;
  const sendMoney = from && quote ? money(from.asset === code?.currency ? owed : quote.send.amount, from.asset) : undefined;
  const owedMoney = code ? money(owed || "0", code.currency) : undefined;
  const ok = from && sendMoney && amountValid(sendMoney.amount, from.balance);

  const onCode = (value: string) => {
    setProblem(null);
    setPayload(value);
    resolve.mutate(value, {
      onSuccess: (c) => {
        setCode(c);
        setAmount(c.amount ?? "");
        setStage("pay");
      },
      onError: (e) => setProblem(e instanceof ApiError && e.code === "unsupported_code" ? t("scan.unsupported") : errorMessage(e)),
    });
  };
  // The camera restarts if this changes, so keep it stable for its lifetime.
  const onCodeRef = useRef(onCode);
  useEffect(() => {
    onCodeRef.current = onCode;
  });
  const [stableOnCode] = useState(() => (value: string) => onCodeRef.current(value));

  const onFile = async (file: File | undefined) => {
    if (!file || !uploadCanvas.current) return;
    setProblem(null);
    try {
      const bitmap = await createImageBitmap(file);
      const value = await decode(bitmap, uploadCanvas.current, nativeDetector());
      if (value) onCode(value);
      else setProblem(t("scan.notFound"));
    } catch {
      setProblem(t("scan.notFound"));
    }
  };

  const submit = () => {
    if (!from) return;
    pay.mutate(
      { payload, fromHoldingId: from.id, amount: owed },
      {
        onSuccess: (tx) => {
          setResult(tx);
          setStage("result");
        },
        onError: () => setStage("review"),
      },
    );
  };

  let body: React.ReactNode = null;
  let footer: React.ReactNode = null;
  let back: Stage | undefined;
  let title = t("scan.title");

  if (stage === "scan") {
    const extras = (
      <div className="grid gap-2">
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        <canvas ref={uploadCanvas} hidden />
        <Button size="lg" loading={resolve.isPending} onClick={() => fileInput.current?.click()}>
          <ImageUp strokeWidth={1.5} />
          {t("scan.upload")}
        </Button>
        {MOCKING && (
          <Button variant="ghost" onClick={() => onCode(SAMPLE_CODE)}>
            <Sparkles strokeWidth={1.5} />
            {t("scan.sample")}
          </Button>
        )}
      </div>
    );
    const handoff = typeof window === "undefined" ? "" : `${window.location.origin}/${locale}/home#scan`;
    body = (
      <>
        {desktop ? (
          <div className="grid justify-items-center gap-4 text-center">
            <div className="grid gap-1">
              <h3 className="text-h3">{t("scan.handoffTitle")}</h3>
              <p className="max-w-[40ch] text-text-muted">{t("scan.handoffBody")}</p>
            </div>
            {handoff && <QrCode value={handoff} label={t("scan.handoffQr")} />}
            <p className="text-caption text-text-muted">{t("scan.or")}</p>
          </div>
        ) : (
          resolve.isPending ? null : <Camera onCode={stableOnCode} />
        )}
        {problem && <Alert tone="negative" title={problem} />}
        {extras}
      </>
    );
  } else if (stage === "from" && code) {
    back = "pay";
    body = (
      <>
        <StepHeading>{t("scan.payFrom")}</StepHeading>
        <HoldingGroups holdings={sources} value={from?.id} label={t("scan.payFrom")} onChange={(id) => (setFromId(id), setStage("pay"))} />
      </>
    );
  } else if (stage === "pay" && code && owedMoney) {
    back = "scan";
    body = (
      <>
        <div className="flex items-center gap-3">
          <Avatar>{initials(code.merchant.name)}</Avatar>
          <div className="min-w-0">
            <p className="strong truncate">{code.merchant.name}</p>
            <p className="text-body-small text-text-muted">{t("scan.merchantAt", { city: code.merchant.city })}</p>
          </div>
        </div>
        <AmountField label={t("scan.amount")} asset={code.currency} value={code.amount ?? amount} readOnly={Boolean(code.amount)} hint={code.amount ? t("scan.fixedAmount") : undefined} onChange={setAmount} autoFocus={!code.amount} />
        {from ? (
          <div className="grid gap-2">
            <StepHeading>{t("scan.payFrom")}</StepHeading>
            <SourceRow holding={from} changeLabel={tc("change")} onChange={sources.length > 1 ? () => setStage("from") : undefined} />
            {sendMoney && !amountValid(sendMoney.amount, from.balance) && Number(owed) > 0 && (
              <p className="num text-body-small text-negative">{tc("overBalance", { amount: format.money(from.balance) })}</p>
            )}
          </div>
        ) : (
          <Alert tone="info" title={t("transfer.nothingHere")} />
        )}
        {from && quote && from.asset !== code.currency && (
          <>
            <RateDivider>{rateLine(from.asset, code.currency, quote.rate)}</RateDivider>
            <QuoteSummary
              rows={[
                { label: t("send.youSend"), value: format.money(quote.send) },
                { label: tc("quote.feeWithRate", { rate: feeRate(quote.feeRate) }), value: format.money(quote.fee) },
              ]}
              quote={quote}
            />
          </>
        )}
      </>
    );
    footer = (
      <Button variant="primary" size="lg" disabled={!ok || (from?.asset !== code.currency && !quote)} onClick={() => setStage("review")}>
        {tc("review")}
      </Button>
    );
  } else if (stage === "review" && code && from && sendMoney && owedMoney) {
    back = "pay";
    body = (
      <>
        <Summary>{t.rich("scan.reviewSummary", { amount: format.money(sendMoney), merchant: code.merchant.name, from: labelOf(from), b: (c) => <b>{c}</b> })}</Summary>
        <Card className="p-4">
          <KeyValues
            items={[
              { label: t("scan.merchantGets"), value: format.money(owedMoney) },
              ...(quote && from.asset !== code.currency
                ? [
                    { label: tc("quote.rate"), value: rateLine(from.asset, code.currency, quote.rate) },
                    { label: tc("quote.fee"), value: format.money(quote.fee) },
                  ]
                : []),
              { label: tc("quote.arrives"), value: quote?.arrival ?? "—" },
            ]}
          />
        </Card>
        {pay.isError && <Alert tone="negative" title={t("send.errorTitle")}>{errorMessage(pay.error)}</Alert>}
      </>
    );
    footer = (
      <Button variant="primary" size="lg" onClick={() => setStage(from.kind === "crypto" ? "sign" : "identity")}>
        {t("scan.payAmount", { amount: format.money(owedMoney) })}
      </Button>
    );
  } else if (stage === "identity") {
    back = "review";
    title = t("send.confirmTitle");
    body = <ConfirmIdentity onConfirmed={submit} busy={pay.isPending} />;
  } else if (stage === "sign" && code && from && sendMoney) {
    back = "review";
    title = t("sign.title");
    body = (
      <SignWithWallet
        busy={pay.isPending}
        onSigned={submit}
        onReject={() => setStage("review")}
        rows={[
          { label: t("sign.amount"), value: format.money(sendMoney) },
          { label: t("sign.network"), value: from.chain },
          { label: t("sign.to"), value: code.merchant.name },
          { label: t("sign.networkFee"), value: NETWORK_FEE[from.chain ?? ""] ?? "—" },
        ]}
      />
    );
  } else if (stage === "result" && result && code) {
    const paid = result.counterAmount ?? { ...result.amount, amount: new Decimal(result.amount.amount).abs().toString() };
    body = (
      <ResultHeader tone="success" title={t("scan.paidTitle")}>
        {t("scan.paidBody", { amount: format.money(paid), merchant: code.merchant.name })}
      </ResultHeader>
    );
    footer = (
      <Button variant="primary" size="lg" onClick={close}>
        {tc("done")}
      </Button>
    );
  }

  return (
    <FlowPanel
      open
      onOpenChange={(o) => !o && close()}
      title={title}
      step={STEP[stage]}
      steps={4}
      stepKey={stage}
      onBack={back && !pay.isPending ? () => setStage(back) : undefined}
      footer={footer || undefined}
    >
      {body}
    </FlowPanel>
  );
}
