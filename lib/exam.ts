/**
 * Everything about the paper lives here. Change these three lines and the whole
 * page re-points at a different date — nothing else reads a hard-coded date.
 *
 * The date is built with the local-time constructor on purpose. `new Date("2027-01-27")`
 * would parse as UTC midnight, which reads as 26 January for anyone west of Greenwich.
 */
export const EXAM = {
  label: "The paper",
  /** Local time. Month is zero-based: 0 = January. */
  date: new Date(2027, 0, 27, 9, 0, 0, 0),
  /** Shown under the date. Assumed start time — edit alongside `date`. */
  startsAt: "09:00",
};

const MS_PER_DAY = 86_400_000;

export type Phase = "counting" | "today" | "past";

export type DayCell = {
  /** Local midnight of the day this cell represents. */
  date: Date;
  /** Monday-first weekday index, 0–6. */
  weekday: number;
  /** Days from today. 0 is today. */
  offset: number;
  isWeekend: boolean;
  isToday: boolean;
  isExam: boolean;
};

export type Snapshot = {
  phase: Phase;
  /** Whole calendar days between today and exam day. 0 on the day itself. */
  daysLeft: number;
  /** Days since exam day, only meaningful when phase is "past". */
  daysSince: number;
  /** True once the start time has passed — the nine hours where it is today but already under way. */
  hasStarted: boolean;
  weeks: number;
  spareDays: number;
  /** Hours until the exam instant, floored. */
  hoursLeft: number;
  /** Saturdays and Sundays still ahead of today. */
  weekendsLeft: number;
  /**
   * Minutes and seconds left inside the current hour. Paired with `hoursLeft` these
   * form one honest h:m:s reading of the time to the exam instant — deliberately not
   * decomposed into days, because the day count above is a calendar count and the two
   * would disagree for the nine hours before the paper starts.
   */
  mm: number;
  ss: number;
};

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Monday-first weekday index. JS gives Sunday = 0; students think in Mon–Sun weeks. */
export function mondayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

/**
 * Whole calendar days from `a` to `b`, counted midnight to midnight so the number
 * ticks over at local midnight rather than at the exam's clock time. Rounding
 * absorbs the 23- and 25-hour days that daylight saving produces.
 */
export function calendarDaysBetween(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / MS_PER_DAY);
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/**
 * Builds the calendar band: today through exam day, padded with nulls so the
 * first and last weeks line up on real Monday/Sunday boundaries. Kept apart from
 * `snapshot` because it only changes once a day, while the ticker runs every second.
 */
export function buildCalendar(now: Date): (DayCell | null)[] {
  const today = startOfDay(now);
  const examDay = startOfDay(EXAM.date);
  const span = calendarDaysBetween(today, examDay);
  if (span < 0) return [];

  const lead = mondayIndex(today);
  const cells: (DayCell | null)[] = new Array(lead).fill(null);

  for (let i = 0; i <= span; i++) {
    const date = addDays(today, i);
    const weekday = mondayIndex(date);
    cells.push({
      date,
      weekday,
      offset: i,
      isWeekend: weekday >= 5,
      isToday: i === 0,
      isExam: i === span,
    });
  }

  const trail = (7 - (cells.length % 7)) % 7;
  for (let i = 0; i < trail; i++) cells.push(null);

  return cells;
}

/** One pure function of `now` — no hidden clock reads, so it renders the same everywhere. */
export function snapshot(now: Date): Snapshot {
  const diffDays = calendarDaysBetween(now, EXAM.date);
  const msLeft = Math.max(0, EXAM.date.getTime() - now.getTime());

  const phase: Phase = diffDays > 0 ? "counting" : diffDays === 0 ? "today" : "past";
  const daysLeft = Math.max(0, diffDays);

  // Walk forward from today's weekday instead of building Dates — this runs every second.
  const startWeekday = mondayIndex(now);
  let weekendsLeft = 0;
  for (let i = 1; i <= daysLeft; i++) {
    if ((startWeekday + i) % 7 >= 5) weekendsLeft++;
  }

  const totalSeconds = Math.floor(msLeft / 1000);

  return {
    phase,
    daysLeft,
    daysSince: Math.max(0, -diffDays),
    hasStarted: now.getTime() >= EXAM.date.getTime(),
    weeks: Math.floor(daysLeft / 7),
    spareDays: daysLeft % 7,
    hoursLeft: Math.floor(msLeft / 3_600_000),
    weekendsLeft,
    mm: Math.floor(totalSeconds / 60) % 60,
    ss: totalSeconds % 60,
  };
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = [
  "Monday", "Tuesday", "Wednesday", "Thursday",
  "Friday", "Saturday", "Sunday",
];

export const WEEKDAY_INITIALS = ["M", "T", "W", "T", "F", "S", "S"];

export function monthShort(d: Date): string {
  return MONTHS[d.getMonth()].slice(0, 3);
}

export function longDate(d: Date): string {
  return `${WEEKDAYS[mondayIndex(d)]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function shortDate(d: Date): string {
  return `${WEEKDAYS[mondayIndex(d)].slice(0, 3)} ${d.getDate()} ${monthShort(d)}`;
}

/** 3696 → "3 696". Thin-spaced groups read faster than commas at small sizes. */
export function groupDigits(n: number): string {
  return n.toLocaleString("en-US").replace(/,/g, " ");
}

export function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}
