/** One block of time people can answer for. `key` is the local time, like "2027-06-12 14:00". */
export type Slot = { key: string; start: Date; end: Date };

export type SlotOptions = {
  /** Local dates, like "2027-06-12". */
  days: string[];
  /** First start, like "09:00". */
  from: string;
  /** Last end, like "18:00" or "24:00". */
  to: string;
  /** Length of one slot in minutes. */
  every: number;
  /** IANA time zone, like "Europe/Zurich". */
  zone: string;
};

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Lists every slot that really exists in the given time zone. */
export function listSlots({ days, from, to, every, zone }: SlotOptions): Slot[] {
  if (!Number.isInteger(every) || every <= 0) throw new RangeError('every must be a whole number of minutes');
  const slots: Slot[] = [];
  for (const day of new Set(days)) {
    for (let minute = toMinutes(from); minute + every <= toMinutes(to); minute += every) {
      const time = toTime(minute);
      const start = toInstant(day, time, zone);
      if (start) slots.push({ key: `${day} ${time}`, start, end: new Date(start.getTime() + every * MINUTE) });
    }
  }
  return slots.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/**
 * Turns a local time into an exact moment, or null when that isn't possible.
 *
 * Clocks change twice a year. In spring one hour doesn't exist, and in autumn one hour
 * happens twice. Both would send people to the wrong time, so neither is offered.
 */
export function toInstant(day: string, time: string, zone: string): Date | null {
  const wanted = `${day} ${time}`;
  const asUtc = Date.parse(`${day}T${time}:00Z`);
  if (Number.isNaN(asUtc) || toLocal(asUtc, 'UTC') !== wanted)
    throw new RangeError(`Not a real date or time: ${wanted}`);

  // The offset from the day before and the day after covers both sides of a clock change.
  const offsets = new Set([asUtc - DAY, asUtc + DAY].map((moment) => offsetAt(moment, zone)));
  const matches = [...offsets].map((offset) => asUtc - offset).filter((moment) => toLocal(moment, zone) === wanted);
  return matches.length === 1 ? new Date(matches[0]!) : null;
}

/** The local date and time at a moment, like "2027-06-12 14:00". */
function toLocal(moment: number, zone: string): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(moment);
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
}

/** How far local time is from UTC at a moment, in milliseconds. */
function offsetAt(moment: number, zone: string): number {
  return Date.parse(`${toLocal(moment, zone).replace(' ', 'T')}:00Z`) - moment;
}

function toMinutes(time: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  const minutes = match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
  if (!match || Number(match[2]) > 59 || minutes > 24 * 60) throw new RangeError(`Not a time: ${time}`);
  return minutes;
}

function toTime(minutes: number): string {
  return [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join(':');
}
