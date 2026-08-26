# The paper

A day counter running to **27 January 2027, 09:00** — the day of the paper.

The page opens on the number of days left, then draws every one of those days as a
square on a real Monday–Sunday calendar, so the block visibly loses a square each
morning. Weekends read brighter, today is outlined, and the paper is the one yellow
square at the end.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
```

```bash
npm run build && npm start   # production
```

## Change the date

Everything about the target lives in `lib/exam.ts`:

```ts
export const EXAM = {
  label: "The paper",
  date: new Date(2027, 0, 27, 9, 0, 0, 0),  // month is zero-based: 0 = January
  startsAt: "09:00",
};
```

Nothing else in the project hard-codes a date. The 09:00 start time is an assumption —
edit `date` and `startsAt` together.

## How the counting works

Two different numbers, computed two different ways, because a single computation would
be wrong for one of them:

- **Days left** is a calendar-date difference — local midnight to local midnight. It
  ticks over at midnight, which is what "154 days left" means to a person. Rounding
  absorbs the 23- and 25-hour days daylight saving produces.
- **Hours : minutes : seconds** counts down to the actual exam instant. It is shown as
  total hours rather than being split into days, so it can never contradict the day
  count during the nine hours before the paper starts.

The date is built with `new Date(2027, 0, 27, 9, 0, 0, 0)` rather than
`new Date("2027-01-27")`, which would parse as UTC midnight and read as 26 January for
anyone west of Greenwich.

The clock is read only on the client, after mount — the server renders placeholders, so
there is no hydration mismatch to paper over.

### States

| Situation | What the page shows |
| --- | --- |
| Before the day | The day count, the stat band, and the calendar |
| The day itself | `0`, a line noting the start time, a one-square calendar |
| After the start time | The same, phrased in the past tense |
| After the day | Days since, and nothing else — the band and calendar are gone |

## Layout

```
app/
  layout.tsx     fonts + metadata
  page.tsx       renders <Countdown />
  globals.css    the whole design system: tokens, layout, motion
components/
  Countdown.tsx  clock, hero, stat band, copy
  Calendar.tsx   the day grid and its month ruler
lib/
  exam.ts        the date, and every calculation that depends on it
```

## Design notes

Ink-dark ground with faint graph-paper ruling. Bricolage Grotesque for the count,
Newsreader for prose, Martian Mono for labels and data. One accent — highlighter
yellow — spent in exactly two places: the swipe under the count and the square that is
exam day. Nothing else is allowed to be yellow.

The calendar is one element in two orientations. Wide screens read it a week per
column; narrow screens get the same DOM in an ordinary seven-across calendar, because a
seven-row column grid and a seven-column row grid are transposes of the same sequence.

Responsive to 360px, keyboard focus is visible, `prefers-reduced-motion` is respected,
and the per-second ticker is hidden from screen readers so it cannot talk over the rest
of the page.
