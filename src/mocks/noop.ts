/** Server-side stand-in for the browser-only mock worker. Never called. */
export function setupWorker(): never {
  throw new Error("The mock worker only runs in the browser.");
}
