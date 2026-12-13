import { setupWorker } from "vt-msw-browser";
import { handlers } from "./handlers/index";

export const worker = setupWorker(...handlers);
