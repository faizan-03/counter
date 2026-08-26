"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Calendar from "./Calendar";
import {
  buildCalendar,
  EXAM,
  groupDigits,
  longDate,
  pad2,
  shortDate,
  snapshot,
  startOfDay,
  type Snapshot,
} from "@/lib/exam";

/**
 * Runs the number from zero to its real value once, on first paint, then hands over
 * to the live value so the daily rollover is a plain change rather than a re-run.
 */
function useCountUp(target: number | null): number {
  const [value, setValue] = useState(0);
  const introPlayed = useRef(false);

  useEffect(() => {
    if (target === null) return;

    if (introPlayed.current) {
      setValue(target);
      return;
    }
    introPlayed.current = true;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || target === 0) {
      setValue(target);
      return;
    }

    const duration = 950;
    let raf = 0;
    let start = 0;
    const step = (t: number) => {
      if (!start) start = t;
      const p = Math.min(1, (t - start) / duration);
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      setValue(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return value;
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function heroLine(snap: Snapshot) {
  const weekends =
    snap.weekendsLeft === 0
      ? "No weekend left"
      : `${plural(snap.weekendsLeft, "weekend day")} to go`;

  if (snap.phase === "past") {
    return (
      <>
        The paper was <em>{plural(snap.daysSince, "day")} ago</em>. Nothing left on this
        clock.
      </>
    );
  }
  if (snap.phase === "today") {
    return snap.hasStarted ? (
      <>
        It started at {EXAM.startsAt}, <em>today</em>. Go well.
      </>
    ) : (
      <>
        It happens <em>today</em>, at {EXAM.startsAt}. Read every question twice before
        you write anything.
      </>
    );
  }
  if (snap.daysLeft <= 7) {
    return (
      <>
        <em>Final week.</em> {weekends}. Past this point sleep counts for more than
        another pass through the notes.
      </>
    );
  }
  if (snap.daysLeft <= 31) {
    return (
      <>
        <em>Under a month.</em> {weekends} — which is most of the time you still
        actually control.
      </>
    );
  }
  return (
    <>
      That is <em>{plural(snap.weeks, "week")}</em>
      {snap.spareDays > 0 ? ` and ${plural(snap.spareDays, "day")}` : ""}, and{" "}
      {snap.weekendsLeft} of the days ahead are weekend days — where the long,
      uninterrupted reading tends to happen.
    </>
  );
}

export default function Countdown() {
  const [now, setNow] = useState<Date | null>(null);

  // The clock only exists on the client. The server renders placeholders, so there is
  // nothing for React to reconcile and no hydration mismatch to suppress.
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const snap = useMemo(() => (now ? snapshot(now) : null), [now]);

  // The calendar only changes at midnight, so it is keyed to the day, not the second.
  const dayKey = now ? startOfDay(now).getTime() : 0;
  const cells = useMemo(() => (dayKey ? buildCalendar(new Date(dayKey)) : []), [dayKey]);

  const shownDays = useCountUp(snap ? snap.daysLeft : null);

  // Re-checked on every tick rather than only when the day changes: the App Router
  // writes the static metadata title after hydration and would otherwise win the race.
  useEffect(() => {
    if (!snap) return;
    const next =
      snap.phase === "counting"
        ? `${plural(snap.daysLeft, "day")} — the paper`
        : snap.phase === "today"
          ? "Today — the paper"
          : "The paper — done";
    if (document.title !== next) document.title = next;
  }, [snap]);

  const urgent = snap !== null && snap.phase === "counting" && snap.daysLeft <= 14;

  return (
    <main className="page">
      <header className="masthead">
        <span className="masthead__mark">{EXAM.label}</span>
        <span className="masthead__meta">
          {shortDate(EXAM.date)} {EXAM.date.getFullYear()} · {EXAM.startsAt}
        </span>
      </header>

      <section className="hero">
        <p className="eyebrow">
          {snap?.phase === "past" ? "Days since the paper" : "Days until the paper"}
        </p>

        <div className="hero__count">
          <span className="hero__figure">
            <span
              className={`hero__swipe${urgent ? " hero__swipe--alarm" : ""}`}
              aria-hidden="true"
            />
            {snap === null ? (
              <span className="hero__number skeleton" aria-hidden="true">
                000
              </span>
            ) : (
              <span className="hero__number">
                {snap.phase === "past" ? snap.daysSince : shownDays}
              </span>
            )}
          </span>
        </div>

        <p className="hero__line">
          {snap === null ? (
            <span className="skeleton">Reading the clock…</span>
          ) : (
            heroLine(snap)
          )}
        </p>

        {snap !== null && (
          <p className="sr-only">
            {snap.phase === "past"
              ? `The paper was on ${longDate(EXAM.date)}.`
              : snap.phase === "today"
                ? `The paper is today, ${longDate(EXAM.date)}, at ${EXAM.startsAt}.`
                : `${plural(snap.daysLeft, "day")} until the paper on ${longDate(EXAM.date)} at ${EXAM.startsAt}.`}
          </p>
        )}
      </section>

      {snap?.phase !== "past" && (
        <section className="band">
          <div className="stat">
            <span className="stat__value">
              {snap === null ? (
                <span className="skeleton">—</span>
              ) : (
                <>
                  {snap.weeks}
                  <i>w</i>
                  {snap.spareDays}
                  <i>d</i>
                </>
              )}
            </span>
            <span className="stat__label">Weeks and days left</span>
          </div>

          <div className="stat">
            <span className="stat__value">
              {snap === null ? <span className="skeleton">—</span> : snap.weekendsLeft}
            </span>
            <span className="stat__label">Weekend days left</span>
          </div>

          {/* Aria-hidden as a whole: a per-second readout would talk over everything
              else, and the day count above already carries the information. */}
          <div className="stat" aria-hidden="true">
            <span className="stat__value">
              {snap === null ? (
                <span className="skeleton">—</span>
              ) : (
                <>
                  {groupDigits(snap.hoursLeft)}
                  <span className="stat__sep">:</span>
                  {pad2(snap.mm)}
                  <span className="stat__sep">:</span>
                  <span className="stat__tick-sec">{pad2(snap.ss)}</span>
                </>
              )}
            </span>
            <span className="stat__label">Hours · minutes · seconds</span>
          </div>
        </section>
      )}

      {cells.length > 0 && snap !== null && (
        <Calendar cells={cells} daysLeft={snap.daysLeft} />
      )}

      <footer className="footer">
        <span>Counted in your local time zone</span>
        <span>
          Set the date in <code>lib/exam.ts</code>
        </span>
      </footer>
    </main>
  );
}
