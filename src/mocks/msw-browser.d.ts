// "vt-msw-browser" resolves to msw/browser in browser bundles and to a stub elsewhere (see next.config.ts).
declare module "vt-msw-browser" {
  export * from "msw/browser";
}
