import Decimal from "decimal.js";
import { http, type HttpHandler } from "msw";
import type { ChatIntent, ChatMessage, ChatRequest, ChatResponse } from "@/features/chat/api";
import { intlLocale } from "@/lib/i18n/config";
import { formatMoney } from "@/lib/money";
import { bank, currentMember, me, memberName, MockError, type TxRow } from "../db/core";
import { HELP_ARTICLES, HELP_FAQ, HELP_TOPICS, type HelpArticleRow, type HelpTopicRow } from "../db/help";
import { createStore, localise, newId, T, type Lang, type Text } from "../db/store";
import { handle, query, route } from "./util";

/* ---------------------------------------------------------------- help centre */

const count = (topicId: string) => HELP_ARTICLES.filter((a) => a.topicId === topicId).length;
const viewTopic = (topic: HelpTopicRow, lang: Lang) => ({ ...localise(topic, lang), count: count(topic.id) });
const link = (a: HelpArticleRow, lang: Lang) => ({ slug: a.slug, title: a.title[lang], summary: a.summary[lang] });
const article = (slug: string) => {
  const found = HELP_ARTICLES.find((a) => a.slug === slug);
  if (!found) throw new MockError(404, "not_found");
  return found;
};

/** All the text of an article, for search. */
const texts = (a: HelpArticleRow, lang: Lang) => [
  a.title[lang],
  a.summary[lang],
  ...a.body.flatMap((b) => (b.kind === "steps" ? b.items.map((i) => i[lang]) : [b.text[lang]])),
];

/** The sentence around the first match, so results show why they matched. */
function snippet(text: string, index: number) {
  const before = text.slice(0, index);
  const start = Math.max(before.search(/[^.。!?！？]*$/), 0);
  const endMatch = text.slice(index).search(/[.。!?！？]/);
  const end = endMatch === -1 ? text.length : index + endMatch + 1;
  return text.slice(start, end).trim();
}

export function searchArticles(q: string, lang: Lang) {
  const needle = q.trim().toLowerCase();
  if (!needle) return [];
  const words = needle.split(/\s+/).filter(Boolean);
  return HELP_ARTICLES.flatMap((a) => {
    const all = texts(a, lang);
    const haystack = all.join(" ").toLowerCase();
    if (!words.every((w) => haystack.includes(w))) return [];
    // Prefer a field with the whole phrase, then the first word.
    for (const term of [needle, words[0]]) {
      for (const [i, text] of all.entries()) {
        const at = text.toLowerCase().indexOf(term);
        if (at !== -1) return [{ score: (i === 0 ? 0 : 10) + (term === needle ? 0 : 5), item: { slug: a.slug, title: a.title[lang], topic: HELP_TOPICS.find((t) => t.id === a.topicId)!.title[lang], snippet: i === 0 ? a.summary[lang] : snippet(text, at) } }];
      }
    }
    return [];
  })
    .sort((a, b) => a.score - b.score)
    .map((r) => r.item);
}

const helpCentre: HttpHandler[] = [
  http.get(
    route("/help"),
    handle(({ lang }) => ({
      topics: HELP_TOPICS.map((t) => viewTopic(t, lang)),
      faqs: HELP_FAQ.map((slug) => {
        const a = article(slug);
        return { slug, question: a.title[lang], answer: a.summary[lang] };
      }),
      status: { state: "operational", checkedAt: new Date(Date.now() - 2 * 60_000).toISOString() },
    })),
  ),
  http.get(
    route("/help/topics/:id"),
    handle(({ params, lang }) => {
      const topic = HELP_TOPICS.find((t) => t.id === params.id);
      if (!topic) throw new MockError(404, "not_found");
      return { topic: viewTopic(topic, lang), articles: HELP_ARTICLES.filter((a) => a.topicId === topic.id).map((a) => link(a, lang)) };
    }),
  ),
  http.get(
    route("/help/articles/:slug"),
    handle(({ params, lang }) => {
      const a = article(params.slug);
      const topic = HELP_TOPICS.find((t) => t.id === a.topicId)!;
      return {
        slug: a.slug,
        topic: { id: topic.id, title: topic.title[lang] },
        title: a.title[lang],
        summary: a.summary[lang],
        body: localise(a.body, lang),
        updatedAt: a.updatedAt,
        related: HELP_ARTICLES.filter((x) => x.topicId === a.topicId && x.slug !== a.slug).map((x) => link(x, lang)),
      };
    }),
  ),
  http.get(
    route("/help/search"),
    handle(({ request, lang }) => ({ items: searchArticles(query(request).get("q") ?? "", lang) }), { latency: 120 }),
  ),
  http.post(
    route("/help/articles/:slug/feedback"),
    handle(({ params }) => {
      article(params.slug);
    }),
  ),
];

/* ---------------------------------------------------------------- support chat */

/**
 * Scripted replies so the chat can be tried end to end. The assistant answers from the
 * business's own data where it can, then from help articles, and hands over to a person
 * when asked or when it has no answer.
 */
const AGENT = "Jonas";
const chatStore = createStore("chat", () => ({ agents: {} as Record<string, string> }));

const money = (amount: TxRow["amount"], lang: Lang) => formatMoney({ ...amount, amount: new Decimal(amount.amount).abs().toString() }, intlLocale[lang]);
const say = (from: ChatMessage["from"], text: Text, lang: Lang, extra: Partial<ChatMessage> = {}): ChatMessage => ({
  id: newId("msg"),
  from,
  text: text[lang],
  at: new Date().toISOString(),
  ...extra,
});
const openPayment = (tx: TxRow, lang: Lang) => ({ label: T("Open payment", "查看付款")[lang], href: `/transactions/${tx.id}` });
const latest = (match: (tx: TxRow) => boolean) =>
  [...bank().transactions].filter(match).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))[0];

const KEYWORDS: [ChatIntent | "context", RegExp][] = [
  ["person", /\b(person|human|agent|someone|staff|call me)\b|人工|真人|客服人员|转人工/i],
  ["failed", /\b(fail|failed|failing|reject|rejected|bounced?)\b|失败|拒收|被拒|退回/i],
  ["where", /\b(where|status|arriv|track|pending|waiting|approv)/i],
  ["where", /到哪|进度|状态|到账|审批|还没/],
  ["limit", /\blimits?\b|限额/i],
  ["context", /\b(this|it|why)\b|这笔|这个|为什么/i],
];

function classify(text: string): ChatIntent | "context" | undefined {
  return KEYWORDS.find(([, pattern]) => pattern.test(text))?.[0];
}

function aboutPayment(tx: TxRow, lang: Lang): ChatMessage {
  const amount = money(tx.amount, lang);
  const to = tx.counterparty ?? "—";
  switch (tx.status) {
    case "failed":
      return say(
        "assistant",
        T(
          `The ${amount} payment to ${to} failed: ${tx.failureReason?.en ?? "the recipient's bank couldn't accept it"}. No money left your account. Check the details with ${to} and send it again from the payment's page. The support reference is ${tx.supportRef ?? "on the payment"}.`,
          `向 ${to} 支付的 ${amount} 失败：${tx.failureReason?.zh ?? "收款银行无法入账"}。您的账户未被扣款。请与 ${to} 核对信息后，在付款详情页重新付款。支持编号为 ${tx.supportRef ?? "详见付款页面"}。`,
        ),
        lang,
        { link: openPayment(tx, lang) },
      );
    case "pending_approval": {
      const waiting = tx.approval ? tx.approval.approverIds.filter((id) => !tx.approval!.decisions[id]) : [];
      const left = tx.approval ? tx.approval.required - Object.values(tx.approval.decisions).filter((d) => d.decision === "approved").length : 1;
      const mine = waiting.includes(currentMember().id);
      const others = waiting.filter((id) => id !== currentMember().id).map(memberName).join(lang === "zh" ? "、" : " and ");
      const who = mine
        ? T("You can approve it from the payment's page.", "您可以在付款详情页批准。")
        : others
          ? T(`${others} ${waiting.length === 1 ? "has" : "have"} been notified.`, `已通知 ${others}。`)
          : T("", "");
      return say(
        "assistant",
        T(
          `The ${amount} payment to ${to} is waiting for ${left === 1 ? "one more approval" : `${left} more approvals`}. No money has left yet. ${who.en}`.trim(),
          `向 ${to} 支付的 ${amount} 还需 ${left} 人批准，资金尚未扣除。${who.zh}`,
        ),
        lang,
        { link: openPayment(tx, lang) },
      );
    }
    case "scheduled":
      return say("assistant", T(`The ${amount} payment to ${to} is scheduled. You can cancel it from the payment's page until it goes.`, `向 ${to} 支付的 ${amount} 已排期，发出前可在付款详情页取消。`), lang, { link: openPayment(tx, lang) });
    case "processing":
      return say("assistant", T(`The ${amount} payment to ${to} has been sent and is on its way. ${tx.arrival?.en ?? ""}`.trim(), `向 ${to} 支付的 ${amount} 已发出，正在途中。${tx.arrival?.zh ?? ""}`), lang, { link: openPayment(tx, lang) });
    default:
      return say("assistant", T(`The ${amount} payment to ${to} is complete.`, `向 ${to} 支付的 ${amount} 已完成。`), lang, { link: openPayment(tx, lang) });
  }
}

const STOPWORDS = new Set("about after also could does from have help know like make many more much need please should tell than that their them then there they this want what when where which while will with would your".split(" "));

function fromArticles(text: string, lang: Lang): ChatMessage | undefined {
  // Search by each meaningful word and take the article that matches most of them.
  // Chinese has no spaces, so it is matched by overlapping pairs of characters.
  const words = (text.toLowerCase().match(/[a-z]{4,}|[\u4e00-\u9fff]{2,}/g) ?? [])
    .flatMap((w) => (/[a-z]/.test(w) ? [w] : Array.from({ length: w.length - 1 }, (_, i) => w.slice(i, i + 2))))
    .filter((w) => !STOPWORDS.has(w));
  const scores = new Map<string, number>();
  // A word in the title counts more than one in the body.
  for (const w of words)
    for (const r of searchArticles(w, lang)) scores.set(r.slug, (scores.get(r.slug) ?? 0) + (r.title.toLowerCase().includes(w) ? 3 : 1));
  const best = [...scores.entries()].sort((a, b) => b[1] - a[1])[0];
  // One passing mention in a body isn't an answer.
  if (!best || best[1] < 2) return;
  const a = HELP_ARTICLES.find((x) => x.slug === best[0])!;
  return say("assistant", a.summary, lang, { link: { label: a.title[lang], href: `/help/${a.slug}` } });
}

function handOver(conversationId: string, lang: Lang): ChatMessage[] {
  chatStore.get().agents[conversationId] = AGENT;
  chatStore.save();
  const given = me(lang).user.givenName;
  return [
    say("system", T(`${AGENT} from Vectant support joined. He can see this conversation.`, `Vectant 客服 ${AGENT} 已加入，并可查看此前的对话。`), lang),
    say("agent", T(`Hi ${given}, ${AGENT} here. I've read the conversation so you don't need to repeat anything. How can I help?`, `${given}，您好，我是 ${AGENT}。我已阅读之前的对话，您无需重复说明。请问需要什么帮助？`), lang, { author: AGENT }),
  ];
}

export function reply(req: ChatRequest, lang: Lang): ChatResponse {
  const agent = chatStore.get().agents[req.conversationId];
  if (agent) {
    return { agent: { name: agent }, replies: [say("agent", T("Thanks, I'm looking into that now. I'll reply here in a moment.", "好的，我这就为您查看，稍后在这里回复您。"), lang, { author: agent })] };
  }

  // A declined card payment is a card question, not a failed bank payment.
  if (!req.intent && /\bcards?\b|卡/i.test(req.text) && /declin|拒/i.test(req.text)) {
    const a = article("card-declined");
    return { replies: [say("assistant", a.summary, lang, { link: { label: a.title[lang], href: `/help/${a.slug}` } })] };
  }

  const intent = req.intent ?? classify(req.text);
  if (intent === "person") return { agent: { name: AGENT }, replies: handOver(req.conversationId, lang) };

  const contextTx = req.context?.type === "transaction" && req.context.id ? bank().transactions.find((t) => t.id === req.context!.id) : undefined;

  if (intent === "failed") {
    const tx = contextTx?.status === "failed" ? contextTx : latest((t) => t.kind === "send" && t.status === "failed");
    if (tx) return { replies: [aboutPayment(tx, lang)] };
    return { replies: [say("assistant", T("None of your recent payments have failed.", "您最近的付款均未失败。"), lang)] };
  }
  if (intent === "where") {
    const tx = contextTx ?? latest((t) => t.kind === "send" && ["pending_approval", "processing", "scheduled"].includes(t.status));
    if (tx) return { replies: [aboutPayment(tx, lang)] };
    return { replies: [say("assistant", T("All your recent payments have arrived.", "您最近的付款均已到账。"), lang)] };
  }
  if (intent === "limit") {
    const a = article("card-limits");
    return { replies: [say("assistant", a.summary, lang, { link: { label: T("Open Cards", "打开卡片")[lang], href: "/cards" } })] };
  }
  if (intent === "context" && contextTx) return { replies: [aboutPayment(contextTx, lang)] };

  const answer = fromArticles(req.text, lang);
  if (answer) return { replies: [answer] };
  return {
    replies: [
      say("assistant", T("I don't have a good answer for that. A person from support can help: choose Talk to a person and they'll join this chat.", "这个问题我暂时无法很好地回答。人工客服可以帮您：请选择“转人工客服”，客服会加入此对话。"), lang),
    ],
  };
}

const chat: HttpHandler[] = [
  http.post(
    route("/chat/messages"),
    handle(async ({ request, lang }) => reply((await request.json()) as ChatRequest, lang), { latency: 1100 }),
  ),
];

/** Mock endpoints for the help area and support chat. */
export const helpHandlers: HttpHandler[] = [...helpCentre, ...chat];
