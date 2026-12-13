import type { Messages } from "@/lib/i18n/messages";

declare module "use-intl" {
  interface AppConfig {
    Messages: Messages;
  }
}
