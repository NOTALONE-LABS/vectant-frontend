import { coreHandlers } from "./core";
import { cardsHandlers } from "./cards";
import { paymentsHandlers } from "./payments";
import { earnHandlers } from "./earn";
import { borrowHandlers } from "./borrow";
import { tradeHandlers } from "./trade";
import { teamHandlers } from "./team";
import { settingsHandlers } from "./settings";
import { helpHandlers } from "./help";
import { authHandlers } from "./auth";
import { onboardingHandlers } from "./onboarding";
import { accountsHandlers } from "./accounts";
import { moveHandlers } from "./move";
import { notificationsHandlers } from "./notifications";

/**
 * Each area keeps its mock endpoints in its own file in this folder.
 * Area handlers come first so an area can refine a core endpoint.
 */
export const handlers = [
  // First: answers as a brand-new business when that preview is on, otherwise passes through.
  ...onboardingHandlers,
  ...cardsHandlers,
  ...paymentsHandlers,
  ...earnHandlers,
  ...borrowHandlers,
  ...tradeHandlers,
  ...teamHandlers,
  ...settingsHandlers,
  ...helpHandlers,
  ...authHandlers,
  ...accountsHandlers,
  ...moveHandlers,
  ...notificationsHandlers,
  ...coreHandlers,
];
