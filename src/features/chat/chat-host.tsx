"use client";

import { ArrowDown, ArrowLeftRight, ArrowRight, ArrowUp, CreditCard, Layers, Lock, MessageCircle, RotateCw, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useTranslations } from "use-intl";
import { LogoSymbol } from "@/components/brand/logo";
import { IconButton } from "@/components/ui/button";
import { useMe } from "@/lib/api/queries";
import { useLocalePath } from "@/lib/i18n/navigation";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import { useChatSend, type ChatIntent, type ChatMessage, type ChatRequest } from "./api";
import { maskSensitive } from "./mask";
import { useChat, type ChatContext } from "./store";

const CHIPS: ChatIntent[] = ["where", "failed", "limit", "person"];
let sent = 0;
const ownMessage = (text: string): ChatMessage => ({ id: `me_${Date.now().toString(36)}_${sent++}`, from: "me", text, at: new Date().toISOString() });
const CONTEXT_ICONS: Record<ChatContext["type"], LucideIcon> = { transaction: ArrowLeftRight, card: CreditCard, loan: Layers, general: MessageCircle };

/**
 * The support chat. Mounted once in the app shell so it stays open across pages.
 * Desktop: a 384 px floating panel that doesn't block the page. Mobile: a full-height sheet.
 */
export function ChatHost() {
  const open = useChat((s) => s.open);
  const [ready, setReady] = useState(false);

  // The conversation is kept for the tab; read it back once the page is interactive.
  useEffect(() => {
    void Promise.resolve(useChat.persist.rehydrate()).then(() => setReady(true));
  }, []);

  if (!ready || !open) return null;
  return <ChatPanel />;
}

function ChatPanel() {
  const t = useTranslations("chat");
  const href = useLocalePath();
  const desktop = useMediaQuery("(min-width: 768px)");
  const me = useMe();
  const { context, conversationId, messages, agent, hide, add, setAgent } = useChat();
  const send = useChatSend();
  const [draft, setDraft] = useState("");
  const [maskedNote, setMaskedNote] = useState(false);
  const [failed, setFailed] = useState<ChatRequest | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { bodyRef, onScroll, unseen, toBottom } = useStickToBottom(messages.length + (send.isPending ? 1 : 0));

  useEffect(() => {
    if (desktop) inputRef.current?.focus();
  }, [desktop]);

  const deliver = useCallback(
    (request: ChatRequest) => {
      setFailed(null);
      send.mutate(request, {
        onSuccess: (response) => {
          // Ignore answers to a conversation that has since been replaced.
          if (useChat.getState().conversationId !== request.conversationId) return;
          add(response.replies);
          if (response.agent) setAgent(response.agent);
        },
        onError: () => setFailed(request),
      });
    },
    [send, add, setAgent],
  );

  const say = (text: string, intent?: ChatIntent) => {
    if (send.isPending || !text.trim()) return;
    const masked = maskSensitive(text.trim());
    setMaskedNote(masked.masked);
    add([ownMessage(masked.text)]);
    deliver({ conversationId, text: masked.text, intent, context });
    toBottom();
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (send.isPending || !draft.trim()) return;
    say(draft);
    setDraft("");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  // Grow with the text up to four lines.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 4 * 24 + 18)}px`;
  }, [draft]);

  const name = me.data?.user.givenName ?? "";
  const greeting: ChatMessage = { id: "greeting", from: "assistant", text: context ? t("greetingContext", { name }) : t("greeting", { name }), at: "" };
  const ContextIcon = context ? CONTEXT_ICONS[context.type] : MessageCircle;

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-label={t("label")}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          hide();
        }
      }}
      className={cn(
        "fixed inset-x-0 bottom-0 top-3 z-modal flex flex-col overflow-hidden rounded-t-2xl border-t border-border bg-surface-raised shadow-lg animate-sheet",
        "md:inset-x-auto md:bottom-16 md:end-4 md:top-auto md:h-[min(620px,calc(100%-96px))] md:w-[384px] md:rounded-xl md:border md:animate-rise",
      )}
    >
      <span aria-hidden="true" className="mx-auto mt-2 h-1 w-[36px] shrink-0 rounded-full bg-border-strong md:hidden" />
      <header className="flex items-center gap-3 border-b border-border py-3 pe-2 ps-4">
        <span className="grid size-[36px] shrink-0 place-items-center rounded-full bg-accent-subtle text-accent-text">
          <LogoSymbol className="size-[18px]" />
        </span>
        <div className="grid min-w-0 flex-1">
          <h2 className="strong truncate">{t("title")}</h2>
          <p className="flex items-center gap-1.5 truncate text-caption text-text-muted" aria-live="polite">
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-positive" />
            {agent ? t("statusAgent", { name: agent.name }) : t("statusAssistant")}
          </p>
        </div>
        <IconButton aria-label={t("close")} onClick={hide}>
          <X strokeWidth={1.5} />
        </IconButton>
      </header>

      <div className="relative min-h-0 flex-1">
        <div ref={bodyRef} onScroll={onScroll} className="flex h-full flex-col gap-3 overflow-y-auto overflow-x-hidden p-4" role="log" aria-live="polite" aria-relevant="additions">
          {context && (
            <div className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-sunken text-text-muted [&_svg]:size-4">
                <ContextIcon strokeWidth={1.5} aria-hidden="true" />
              </span>
              <div className="grid min-w-0">
                <p className="strong truncate text-body-small">{t("about", { title: context.title })}</p>
                {context.detail && <p className="num truncate text-caption text-text-muted">{context.detail}</p>}
              </div>
            </div>
          )}
          <Bubble message={greeting} />
          {messages.map((m) => (
            <Bubble key={m.id} message={m} onLink={() => !desktop && hide()} href={href} />
          ))}
          {send.isPending && <Typing label={t("typing")} />}
          {failed && (
            <p role="alert" className="flex items-center justify-end gap-2 text-caption text-negative">
              {t("failed")}
              <button type="button" className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline" onClick={() => deliver(failed)}>
                <RotateCw className="size-3" strokeWidth={1.5} aria-hidden="true" />
                {t("retry")}
              </button>
            </p>
          )}
        </div>
        {unseen && (
          <button
            type="button"
            onClick={toBottom}
            className="absolute bottom-3 start-1/2 inline-flex h-8 -translate-x-1/2 items-center gap-1 rounded-full border border-border bg-surface-raised px-3 text-caption font-medium shadow-md rtl:translate-x-1/2"
          >
            <ArrowDown className="size-[14px]" strokeWidth={1.5} aria-hidden="true" />
            {t("newMessages")}
          </button>
        )}
      </div>

      {!agent && (
        <div className="flex flex-wrap gap-2 px-4 pb-3">
          {CHIPS.map((intent) => (
            <button
              key={intent}
              type="button"
              disabled={send.isPending}
              onClick={() => say(t(`chips.${intent}`), intent)}
              className="h-8 rounded-full border border-border bg-surface px-3 text-body-small font-medium transition-colors duration-fast hover:border-accent-border hover:bg-accent-subtle disabled:text-text-disabled disabled:hover:border-border disabled:hover:bg-surface"
            >
              {t(`chips.${intent}`)}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={submit} className="flex items-end gap-2 border-t border-border px-4 pt-3">
        <label htmlFor="chat-text" className="sr-only">
          {t("message")}
        </label>
        <textarea
          id="chat-text"
          ref={inputRef}
          rows={1}
          value={draft}
          autoComplete="off"
          placeholder={t("placeholder")}
          onChange={(e) => {
            setDraft(e.target.value);
            setMaskedNote(false);
          }}
          onKeyDown={onKeyDown}
          className="min-h-[44px] flex-1 resize-none rounded-md border border-border-strong bg-surface px-3 py-[9px] text-[16px] leading-6 text-text placeholder:text-text-muted transition-[border-color,box-shadow] duration-fast focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-border)] focus:outline-none md:min-h-[40px] md:py-[7px] md:text-body"
        />
        <button
          type="submit"
          aria-label={t("send")}
          disabled={!draft.trim() || send.isPending}
          className="grid size-[44px] shrink-0 place-items-center rounded-md bg-accent text-accent-foreground transition-colors duration-fast hover:bg-accent-hover disabled:bg-surface-sunken disabled:text-text-disabled md:size-10"
        >
          <ArrowUp className="size-5" strokeWidth={1.5} />
        </button>
      </form>
      {maskedNote && (
        <p role="status" className="px-4 pt-2 text-caption text-accent-text">
          {t("masked")}
        </p>
      )}
      <p className="flex items-center gap-2 px-4 pb-[calc(var(--space-3)+env(safe-area-inset-bottom,0px))] pt-2 text-caption text-text-muted">
        <Lock className="size-[14px] shrink-0" strokeWidth={1.5} aria-hidden="true" />
        {t("safety")}
      </p>
    </section>
  );
}

function Bubble({ message, onLink, href }: { message: ChatMessage; onLink?: () => void; href?: (path: string) => string }) {
  const t = useTranslations("chat");
  if (message.from === "system") return <p className="max-w-[80%] self-center text-center text-caption text-text-muted">{message.text}</p>;

  const mine = message.from === "me";
  return (
    <div className={cn("grid max-w-[86%] gap-1", mine ? "justify-items-end self-end" : "justify-items-start self-start")}>
      {!mine && (
        <span className="text-caption text-text-muted">{message.from === "agent" ? t("fromAgent", { name: message.author ?? "" }) : t("fromAssistant")}</span>
      )}
      <div
        className={cn(
          "grid gap-2 whitespace-pre-wrap px-3 py-2 text-body-small [overflow-wrap:anywhere]",
          mine && "rounded-[14px_14px_4px_14px] bg-accent text-accent-foreground",
          message.from === "assistant" && "rounded-[14px_14px_14px_4px] bg-surface-sunken text-text",
          message.from === "agent" && "rounded-[14px_14px_14px_4px] bg-accent-subtle text-text",
        )}
      >
        {message.text}
        {message.link && href && (
          <Link href={href(message.link.href)} onClick={onLink} className="inline-flex w-fit items-center gap-1 font-medium text-accent-text hover:underline">
            {message.link.label}
            <ArrowRight className="size-[14px] rtl:rotate-180" strokeWidth={1.5} aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}

/** Three dots; they stay still when the user prefers reduced motion. */
function Typing({ label }: { label: string }) {
  return (
    <div className="self-start" role="status" aria-label={label}>
      <div className="flex h-[36px] items-center gap-1 rounded-[14px_14px_14px_4px] bg-surface-sunken px-3">
        {[0, 1, 2].map((i) => (
          <i key={i} className="size-1.5 rounded-full bg-text-muted animate-shimmer" style={{ animationDelay: `${i * 180}ms` }} />
        ))}
      </div>
    </div>
  );
}

/** Keeps the newest message in view unless the user has scrolled up to read. */
function useStickToBottom(count: number) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const stuck = useRef(true);
  const [unseen, setUnseen] = useState(false);

  const toBottom = useCallback(() => {
    stuck.current = true;
    setUnseen(false);
    requestAnimationFrame(() => bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight }));
  }, []);

  const onScroll = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;
    stuck.current = el.scrollHeight - el.scrollTop - el.clientHeight < 32;
    if (stuck.current) setUnseen(false);
  }, []);

  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    if (stuck.current) el.scrollTop = el.scrollHeight;
    else setUnseen(true);
  }, [count]);

  return { bodyRef, onScroll, unseen, toBottom };
}
