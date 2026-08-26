"use client";

import { useMemo, useState } from "react";
import { DayCell, longDate, monthShort, WEEKDAY_INITIALS } from "@/lib/exam";

type Props = {
  cells: (DayCell | null)[];
  daysLeft: number;
};

/**
 * The signature element: one square per day between today and the paper, laid out
 * on real Monday–Sunday week boundaries. Wide screens read it left to right, a week
 * per column; narrow screens get the same sequence transposed into an ordinary
 * seven-across calendar. The block visibly loses a square every day.
 */
export default function Calendar({ cells, daysLeft }: Props) {
  const [hovered, setHovered] = useState<DayCell | null>(null);

  const months = useMemo(() => {
    const out: { key: string; label: string; span: number }[] = [];
    for (let w = 0; w * 7 < cells.length; w++) {
      const first = cells.slice(w * 7, w * 7 + 7).find(Boolean);
      if (!first) continue;
      // January carries a year so the turn of the year is legible at a glance.
      // The apostrophe matters: "JAN 27" would read as a date, not a year.
      const label =
        first.date.getMonth() === 0
          ? `${monthShort(first.date)} ’${String(first.date.getFullYear()).slice(2)}`
          : monthShort(first.date);
      const prev = out[out.length - 1];
      if (prev && prev.label === label) prev.span++;
      else out.push({ key: `${label}-${w}`, label, span: 1 });
    }
    return out;
  }, [cells]);

  const caption = hovered ? (
    <>
      <b>{longDate(hovered.date)}</b>
      {hovered.offset === 0
        ? " — today"
        : hovered.isExam
          ? " — the paper"
          : ` — ${hovered.offset} day${hovered.offset === 1 ? "" : "s"} from now`}
    </>
  ) : (
    <>Point at any square to read its date.</>
  );

  return (
    <section className="calendar">
      <div className="calendar__head">
        <p className="eyebrow">Every day you have left</p>
        <p className="calendar__caption">{caption}</p>
      </div>

      <div className="calendar__frame">
        <div className="calendar__spacer" aria-hidden="true" />

        <div className="calendar__months" aria-hidden="true">
          {months.map((m) => (
            <span
              key={m.key}
              className="calendar__month"
              style={{ gridColumn: `span ${m.span}` }}
            >
              {m.label}
            </span>
          ))}
        </div>

        <div className="calendar__weekhead" aria-hidden="true">
          {WEEKDAY_INITIALS.map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>

        <div className="calendar__rail" aria-hidden="true">
          {WEEKDAY_INITIALS.map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>

        <div
          className="calendar__grid"
          role="img"
          aria-label={`${daysLeft} days remaining, drawn as a calendar running from today to the paper.`}
          onMouseLeave={() => setHovered(null)}
        >
          {cells.map((cell, i) =>
            cell === null ? (
              <div key={`pad-${i}`} className="cell cell--pad" aria-hidden="true" />
            ) : (
              <div
                key={cell.date.getTime()}
                aria-hidden="true"
                className={[
                  "cell",
                  cell.isWeekend ? "cell--weekend" : "",
                  cell.offset === 0 ? "cell--today" : "",
                  cell.isExam ? "cell--exam" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={{ "--d": `${Math.min(cell.offset * 4, 900)}ms` } as React.CSSProperties}
                title={longDate(cell.date)}
                onMouseEnter={() => setHovered(cell)}
              />
            ),
          )}
        </div>
      </div>

      <div className="legend" aria-hidden="true">
        <span>
          <i className="is-today" />
          Today
        </span>
        <span>
          <i />
          Weekday
        </span>
        <span>
          <i className="is-weekend" />
          Weekend
        </span>
        <span>
          <i className="is-exam" />
          The paper
        </span>
      </div>
    </section>
  );
}
