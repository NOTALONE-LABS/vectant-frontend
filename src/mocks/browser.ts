import { setupWorker } from "vt-msw-browser";
import { handlers } from "./handlers";

export const worker = setupWorker(...handlers);
