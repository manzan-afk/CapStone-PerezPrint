// Shop business hours. Times are minutes since midnight in the shop's timezone (Philippine Time).
// The same rule is enforced for new orders in firestore.rules, so keep the two in sync.

export const SHOP_TIMEZONE = "Asia/Manila";

export const DAYS = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
];

export function defaultBusinessHours() {
  const days = {};
  DAYS.forEach(({ key }) => {
    days[key] = { open: key !== "sun", start: 8 * 60, end: 17 * 60 };
  });
  return { enabled: false, days };
}

// Fills in any missing days so partially saved or older settings never break the UI.
export function normalizeBusinessHours(settings) {
  const defaults = defaultBusinessHours();
  if (!settings) return defaults;
  const days = {};
  DAYS.forEach(({ key }) => {
    days[key] = { ...defaults.days[key], ...(settings.days?.[key] || {}) };
  });
  return { enabled: Boolean(settings.enabled), days };
}

export function minutesToTimeInput(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function timeInputToMinutes(value) {
  const [hours, mins] = String(value).split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(mins)) return null;
  return hours * 60 + mins;
}

export function formatMinutes(minutes) {
  const hours24 = Math.floor(minutes / 60) % 24;
  const mins = minutes % 60;
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, "0")} ${suffix}`;
}

// Current weekday key and minutes since midnight in the shop's timezone.
export function getShopTime(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: SHOP_TIMEZONE,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return {
    dayKey: get("weekday").slice(0, 3).toLowerCase(),
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export function isShopOpen(settings, now = new Date()) {
  if (!settings || !settings.enabled) return true;
  const { dayKey, minutes } = getShopTime(now);
  const day = settings.days?.[dayKey];
  return Boolean(day?.open) && minutes >= day.start && minutes < day.end;
}

// Human-readable "Opens Monday at 8:00 AM" for the next opening, or "" if it never opens.
export function describeNextOpening(settings, now = new Date()) {
  if (!settings?.enabled) return "";
  const { dayKey, minutes } = getShopTime(now);
  const startIndex = DAYS.findIndex((day) => day.key === dayKey);

  for (let offset = 0; offset <= DAYS.length; offset += 1) {
    const day = DAYS[(startIndex + offset) % DAYS.length];
    const hours = settings.days?.[day.key];
    if (!hours?.open) continue;
    if (offset === 0 && minutes >= hours.start) continue;
    const when = offset === 0 ? "today" : offset === 1 ? "tomorrow" : day.label;
    return `Opens ${when} at ${formatMinutes(hours.start)}`;
  }
  return "";
}

export const SHOP_CLOSED_MESSAGE =
  "We're currently closed, so new orders can't be placed right now.";
