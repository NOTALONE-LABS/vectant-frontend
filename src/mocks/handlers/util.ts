import { delay, HttpResponse, type PathParams } from "msw";
import { API_BASE } from "@/lib/api/client";
import { MockError, session, tick } from "../db/core";
import type { Lang } from "../db/store";

export const route = (path: string) => `${API_BASE}${path}`;
export const langOf = (request: Request): Lang => (request.headers.get("accept-language")?.startsWith("zh") ? "zh" : "en");
export const query = (request: Request) => new URL(request.url).searchParams;

export interface HandlerArgs {
  request: Request;
  params: Record<string, string>;
  lang: Lang;
}

/** Wraps a handler with latency, the session check and error mapping. */
export function handle(fn: (args: HandlerArgs) => unknown, opts: { auth?: boolean; latency?: number } = {}) {
  return async ({ request, params }: { request: Request; params: PathParams }) => {
    await delay(opts.latency ?? 200 + Math.random() * 200);
    if (opts.auth !== false && !session().signedIn) return HttpResponse.json({ code: "unauthenticated" }, { status: 401 });
    tick();
    try {
      const result = await fn({ request, params: params as Record<string, string>, lang: langOf(request) });
      if (result instanceof Response) return result;
      return result === undefined ? new HttpResponse(null, { status: 204 }) : HttpResponse.json(result as never);
    } catch (error) {
      if (error instanceof MockError) return HttpResponse.json({ code: error.code, supportRef: error.supportRef }, { status: error.status });
      if (error instanceof Error && error.message === "insufficient_funds") return HttpResponse.json({ code: "insufficient_funds" }, { status: 422 });
      console.error(error);
      return HttpResponse.json({ code: "unknown", supportRef: "SR-000000" }, { status: 500 });
    }
  };
}
