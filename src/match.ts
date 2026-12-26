import { combine, type Answer } from './answers.ts';
import type { Slot } from './slots.ts';

export type Person = {
  name: string;
  /** Answers by slot key. Leave it out if they haven't replied. Once they reply, an empty slot is a no. */
  times?: Record<string, Answer>;
  /** Answers by idea. An idea they skipped stays unanswered. */
  ideas?: Record<string, Answer>;
};

export type Plan = {
  slots: Slot[];
  people: Person[];
  /** How long the plan takes, in minutes. */
  length: number;
  /** What to do. Leave it out to compare times only. */
  ideas?: string[];
};

export type Match = {
  start: Date;
  end: Date;
  idea?: string;
  yes: string[];
  maybe: string[];
  no: string[];
  unanswered: string[];
  /** True only when the whole group gave a clear yes. One person isn't a group. */
  everyone: boolean;
};

/**
 * Ranks every time, or every time and idea together, from best to worst.
 *
 * Each person is checked on their own before anything is counted. Counting first would let
 * one person's free Saturday and another person's love of brunch add up to a plan nobody can make.
 */
export function findMatches({ slots, people, length, ideas }: Plan): Match[] {
  if (!(length > 0)) throw new RangeError('length must be more than 0 minutes');
  const matches: Match[] = [];
  for (let first = 0; first < slots.length; first++) {
    const run = slotsFrom(slots, first, length);
    if (!run) continue;
    for (const idea of ideas ?? [undefined]) {
      const match = groupBy(people, (person) =>
        combine([
          ...run.map((slot) => timeAnswer(person, slot)),
          ...(idea === undefined ? [] : [ideaAnswer(person, idea)]),
        ]),
      );
      matches.push({
        start: run[0]!.start,
        end: new Date(run[0]!.start.getTime() + length * 60_000),
        ...(idea === undefined ? {} : { idea }),
        ...match,
        everyone: people.length > 1 && match.yes.length === people.length,
      });
    }
  }
  return matches.sort(bestFirst);
}

/** The slots a plan would fill, or null when there is a gap or the day ends too soon. */
function slotsFrom(slots: Slot[], first: number, length: number): Slot[] | null {
  const run: Slot[] = [];
  let minutes = 0;
  for (let i = first; minutes < length; i++) {
    const slot = slots[i];
    const previous = run.at(-1);
    if (!slot || (previous && previous.end.getTime() !== slot.start.getTime())) return null;
    run.push(slot);
    minutes += (slot.end.getTime() - slot.start.getTime()) / 60_000;
  }
  return run.length > 0 ? run : null;
}

function timeAnswer(person: Person, slot: Slot): Answer {
  return person.times ? (person.times[slot.key] ?? 'no') : 'unanswered';
}

function ideaAnswer(person: Person, idea: string): Answer {
  return person.ideas?.[idea] ?? 'unanswered';
}

function groupBy(people: Person[], answerOf: (person: Person) => Answer): Record<Answer, string[]> {
  const groups: Record<Answer, string[]> = { yes: [], maybe: [], no: [], unanswered: [] };
  for (const person of people) groups[answerOf(person)].push(person.name);
  return groups;
}

/** More yes, then more maybe, then fewer unknowns, then the earliest. */
function bestFirst(a: Match, b: Match): number {
  return (
    b.yes.length - a.yes.length ||
    b.maybe.length - a.maybe.length ||
    a.unanswered.length - b.unanswered.length ||
    a.start.getTime() - b.start.getTime()
  );
}
