import { delay, http, HttpResponse, type HttpHandler } from "msw";
import type { Application, Checklist, DocumentItem, Person, Requirement, VerificationStatus } from "@/features/onboarding/types";
import * as db from "../db/core";
import { createStore, inDays, localise, newId, T, type Lang } from "../db/store";
import { handle, route } from "./util";

/** A part-finished application, as if the owner started it last week and came back. */
const applicationStore = createStore<Application>("onboarding", () => ({
  step: 0,
  business: {
    legalName: db.BUSINESSES[0].name,
    tradingName: "Harbourline",
    country: "HK",
    registrationNumber: "3127745",
    incorporatedOn: "2019-03-14",
    industry: "logistics",
    website: "harbourline.com",
    address: "Level 18, One Harbour Square, 181 Hoi Bun Road, Kwun Tong, Hong Kong",
  },
  people: [
    { id: "p_daniel", name: "Daniel Wong", email: "daniel@harbourline.com", role: "both", ownership: "62", identity: "verified" },
    { id: "p_meiling", name: "Mei Ling Chen", email: "meiling@harbourline.com", role: "director", identity: "not_started", isYou: true },
  ],
  documents: [
    { kind: "incorporation", file: { name: "certificate-of-incorporation.pdf", size: 482_113 }, status: "uploaded" },
    { kind: "register", status: "missing" },
    { kind: "address", status: "missing" },
    { kind: "ownership", status: "missing" },
  ],
  products: ["accounts", "cards"],
}));

const app = () => applicationStore.get();

/** Requests answered since the application was sent back. Cleared when it goes back to review. */
const answered = createStore<string[]>("onboarding-answered", () => []);

const REQUIREMENTS: { id: string; title: ReturnType<typeof T>; detail: ReturnType<typeof T>; href: string }[] = [
  {
    id: "rq_address",
    title: T("Proof of address for Daniel Wong", "Daniel Wong 的地址证明"),
    detail: T("A utility bill or bank statement from the last 3 months, showing his name and home address.", "近 3 个月内的水电费账单或银行对账单，需显示其姓名和住址。"),
    href: "/onboarding?step=2",
  },
  {
    id: "rq_identity",
    title: T("Identity check for Mei Ling Chen", "Mei Ling Chen 的身份验证"),
    detail: T("Scan an ID document and take a selfie. It takes about 3 minutes on a phone.", "扫描身份证件并自拍，用手机约需 3 分钟。"),
    href: "/onboarding?step=3",
  },
];

function status(lang: Lang): VerificationStatus {
  const s = db.session();
  return {
    verification: s.verification,
    submittedAt: app().submittedAt ?? (s.verification === "not_started" ? undefined : inDays(-2, 15)),
    requirements: s.verification === "action_required" ? (localise(REQUIREMENTS.filter((r) => !answered.get().includes(r.id)), lang) as Requirement[]) : [],
    reason:
      s.verification === "rejected"
        ? localise(T("We couldn't confirm who owns the business from the documents provided. You can talk to us about what to do next.", "我们无法根据所提供的文件确认企业的所有权。您可以联系我们了解下一步该怎么做。"), lang)
        : undefined,
  };
}

function checklist(): Checklist {
  const s = db.session();
  const live = !s.empty;
  return {
    items: [
      { key: "verify", done: s.verification === "approved" },
      { key: "fund", done: live && db.bank().accounts.some((a) => Number(a.balance) > 0) },
      { key: "invite", done: live && db.bank().members.length > 1 },
      { key: "card", done: live },
    ],
  };
}

/** While "Empty business" is on, the money views answer as a brand-new business. Otherwise the core handlers answer. */
const whenEmpty = (body: (lang: Lang) => unknown) =>
  async ({ request }: { request: Request }) => {
    const s = db.session();
    if (!s.signedIn || !s.empty) return;
    await delay(150);
    return HttpResponse.json(body(request.headers.get("accept-language")?.startsWith("zh") ? "zh" : "en") as never);
  };

const zero = { amount: "0", asset: db.REPORTING };

export const onboardingHandlers: HttpHandler[] = [
  http.get(route("/onboarding"), handle(() => app())),
  http.patch(route("/onboarding"), handle(async ({ request }) => {
    const patch = (await request.json()) as Partial<Application>;
    Object.assign(app(), patch, { savedAt: new Date().toISOString() });
    applicationStore.save();
    return app();
  }, { latency: 250 })),
  http.post(route("/onboarding/documents"), handle(async ({ request }) => {
    const { kind, name, size } = (await request.json()) as { kind: DocumentItem["kind"]; name: string; size: number };
    const doc = app().documents.find((d) => d.kind === kind);
    if (!doc) throw new db.MockError(404, "not_found");
    Object.assign(doc, { file: { name, size }, status: "uploaded" });
    applicationStore.save();
    return app();
  }, { latency: 900 })),
  http.delete(route("/onboarding/documents/:kind"), handle(({ params }) => {
    const doc = app().documents.find((d) => d.kind === params.kind);
    if (doc) Object.assign(doc, { file: undefined, status: "missing" });
    applicationStore.save();
    return app();
  })),
  http.post(route("/onboarding/people"), handle(async ({ request }) => {
    const person = (await request.json()) as Omit<Person, "id" | "identity">;
    app().people.push({ ...person, id: newId("p_"), identity: "not_started" });
    applicationStore.save();
    return app();
  })),
  http.delete(route("/onboarding/people/:id"), handle(({ params }) => {
    app().people = app().people.filter((p) => p.id !== params.id || p.isYou);
    applicationStore.save();
    return app();
  })),
  http.post(route("/onboarding/people/:id/identity"), handle(({ params }) => {
    const person = app().people.find((p) => p.id === params.id);
    if (!person) throw new db.MockError(404, "not_found");
    // Your own check finishes here in the preview; others get a link by email.
    person.identity = person.isYou ? "verified" : "sent";
    applicationStore.save();
    return app();
  }, { latency: 1200 })),
  http.post(route("/onboarding/wallets"), handle(() => {
    // Production: the identity provider creates the embedded wallets in the browser; the API only learns the addresses.
    if (!app().wallets) {
      const pick = (chain: "Ethereum" | "Aptos") => db.bank().wallets.find((w) => w.chain === chain)!;
      app().wallets = (["Ethereum", "Aptos"] as const).map((chain) => ({ chain, address: pick(chain).address }));
      applicationStore.save();
    }
    return app();
  }, { latency: 1800 })),
  http.post(route("/onboarding/submit"), handle(() => {
    app().submittedAt = new Date().toISOString();
    applicationStore.save();
    db.updateSession({ verification: "in_review" });
    return { ok: true };
  }, { latency: 900 })),
  http.get(route("/onboarding/status"), handle(({ lang }) => status(lang))),
  http.post(route("/onboarding/requirements/:id"), handle(({ params }) => {
    answered.get().push(params.id);
    answered.save();
    // Answering the last open request sends the application back to review.
    if (REQUIREMENTS.every((r) => answered.get().includes(r.id))) {
      answered.reset();
      db.updateSession({ verification: "in_review" });
    }
    return { ok: true };
  }, { latency: 900 })),
  http.get(route("/onboarding/checklist"), handle(() => checklist())),

  /* ---------------------------------------------------------------- a brand-new business */
  http.get(route("/balances/summary"), whenEmpty(() => ({ reportingCurrency: db.REPORTING, total: zero, monthChange: zero, split: { cash: zero, crypto: zero, invested: zero, borrowed: zero } }))),
  http.get(route("/cashflow"), whenEmpty(() => ({ period: "90d", granularity: "month", points: [], totalIn: zero, totalOut: zero }))),
  http.get(route("/attention"), whenEmpty(() => ({ items: [] }))),
  http.get(route("/holdings"), whenEmpty(() => ({ items: [] }))),
  http.get(route("/accounts"), whenEmpty(() => ({ items: [], total: zero }))),
  http.get(route("/wallets"), whenEmpty(() => ({ items: [], total: zero }))),
];
