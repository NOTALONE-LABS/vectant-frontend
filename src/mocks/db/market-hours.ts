/** Trading hours for the mock venue, in New York time. Pure, so it can be tested on its own. */

export type Hours = "always" | "stocks" | "bonds" | "commodities";

/** The nth Sunday of a month (UTC date), for US daylight saving rules. */
const nthSunday = (year: number, month: number, n: number) => {
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  return 1 + ((7 - first) % 7) + (n - 1) * 7;
};

/** Day of week and minutes past midnight in New York, without Intl so it stays cheap in loops. */
export function nyClock(t: number) {
  const year = new Date(t).getUTCFullYear();
  // Daylight time runs from 02:00 on the second Sunday of March to 02:00 on the first Sunday of November.
  const start = Date.UTC(year, 2, nthSunday(year, 2, 2), 7);
  const end = Date.UTC(year, 10, nthSunday(year, 10, 1), 6);
  const local = new Date(t + (t >= start && t < end ? -4 : -5) * 3_600_000);
  return { day: local.getUTCDay(), minutes: local.getUTCHours() * 60 + local.getUTCMinutes() };
}

export function isOpen(hours: Hours, t: number) {
  if (hours === "always") return true;
  const { day, minutes } = nyClock(t);
  if (hours === "stocks") return day >= 1 && day <= 5 && minutes >= 570 && minutes < 960;
  if (hours === "bonds") return day >= 1 && day <= 5 && minutes >= 480 && minutes < 1020;
  // Commodities: Sunday 18:00 to Friday 17:00, with a break from 17:00 to 18:00 each day.
  if (day === 6) return false;
  if (day === 0) return minutes >= 1080;
  if (day === 5) return minutes < 1020;
  return minutes < 1020 || minutes >= 1080;
}

const STEP = 5 * 60_000;

export function nextOpen(hours: Hours, t: number) {
  let x = Math.ceil(t / STEP) * STEP;
  for (let i = 0; i < 2000 && !isOpen(hours, x); i++) x += STEP;
  return x;
}

/** The latest moment the market was open, at or before `t`. */
export function lastOpen(hours: Hours, t: number) {
  if (isOpen(hours, t)) return t;
  let x = Math.floor(t / STEP) * STEP;
  for (let i = 0; i < 2000 && !isOpen(hours, x); i++) x -= STEP;
  return x + STEP - 1000;
}
