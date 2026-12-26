import assert from 'node:assert/strict';
import { test } from 'node:test';
import { combine, findMatches, listSlots, toInstant, type Person } from '../src/index.ts';

const slots = listSlots({ days: ['2027-06-12'], from: '10:00', to: '13:00', every: 60, zone: 'Europe/Zurich' });
const at = (time: string) => `2027-06-12 ${time}`;

test('two different people never add up to one match', () => {
  const people: Person[] = [
    { name: 'Mia', times: { [at('10:00')]: 'yes' }, ideas: { Brunch: 'no' } },
    { name: 'Alex', times: { [at('10:00')]: 'no' }, ideas: { Brunch: 'yes' } },
  ];
  const [best] = findMatches({ slots, people, length: 60, ideas: ['Brunch'] });
  assert.deepEqual(best!.yes, []);
});

test('the best plan is the one the same people said yes to', () => {
  const people: Person[] = [
    { name: 'Mia', times: { [at('10:00')]: 'yes', [at('11:00')]: 'yes' }, ideas: { Brunch: 'yes', Museum: 'no' } },
    { name: 'Alex', times: { [at('11:00')]: 'yes' }, ideas: { Brunch: 'yes', Museum: 'yes' } },
  ];
  const [best] = findMatches({ slots, people, length: 60, ideas: ['Museum', 'Brunch'] });
  assert.equal(best!.idea, 'Brunch');
  assert.equal(best!.start.toISOString(), '2027-06-12T09:00:00.000Z');
  assert.equal(best!.everyone, true);
});

test('no reply yet is never treated as a yes', () => {
  const people: Person[] = [{ name: 'Mia', times: { [at('10:00')]: 'yes' } }, { name: 'Alex' }];
  const [best] = findMatches({ slots, people, length: 60 });
  assert.deepEqual(best!.unanswered, ['Alex']);
  assert.equal(best!.everyone, false);
});

test('a maybe is not a yes', () => {
  const people: Person[] = [
    { name: 'Mia', times: { [at('10:00')]: 'yes' } },
    { name: 'Alex', times: { [at('10:00')]: 'maybe' } },
  ];
  const [best] = findMatches({ slots, people, length: 60 });
  assert.deepEqual(best!.maybe, ['Alex']);
  assert.equal(best!.everyone, false);
});

test('one no decides it, even when something else is unanswered', () => {
  assert.equal(combine(['unanswered', 'no']), 'no');
  assert.equal(combine(['yes', 'unanswered']), 'unanswered');
  assert.equal(combine([]), 'unanswered');
});

test('one person is not a group', () => {
  const [best] = findMatches({ slots, people: [{ name: 'Mia', times: { [at('10:00')]: 'yes' } }], length: 60 });
  assert.equal(best!.everyone, false);
});

test('a two-hour plan needs two free hours in a row', () => {
  const people: Person[] = [
    { name: 'Mia', times: { [at('10:00')]: 'yes', [at('12:00')]: 'yes' } },
    { name: 'Alex', times: { [at('10:00')]: 'yes', [at('11:00')]: 'yes', [at('12:00')]: 'yes' } },
  ];
  const matches = findMatches({ slots, people, length: 120 });
  assert.equal(matches.length, 2);
  assert.ok(matches.every((match) => match.no.includes('Mia')));
});

test('a 90-minute plan ends after 90 minutes but needs both hours free', () => {
  const people: Person[] = [{ name: 'Mia', times: { [at('10:00')]: 'yes' } }];
  const first = findMatches({ slots, people, length: 90 })[0]!;
  assert.equal(first.end.toISOString(), '2027-06-12T09:30:00.000Z');
  assert.deepEqual(first.no, ['Mia']);
});

test('a plan never runs from one evening into the next morning', () => {
  const twoDays = listSlots({
    days: ['2027-06-12', '2027-06-13'],
    from: '10:00',
    to: '11:00',
    every: 60,
    zone: 'Europe/Zurich',
  });
  assert.deepEqual(findMatches({ slots: twoDays, people: [], length: 120 }), []);
});

test('the hour that disappears in spring is not offered', () => {
  assert.equal(toInstant('2027-03-28', '02:00', 'Europe/Zurich'), null);
  const night = listSlots({ days: ['2027-03-28'], from: '01:00', to: '05:00', every: 60, zone: 'Europe/Zurich' });
  assert.deepEqual(
    night.map((slot) => slot.key.slice(11)),
    ['01:00', '03:00', '04:00'],
  );
});

test('the hour that happens twice in autumn is not offered', () => {
  assert.equal(toInstant('2027-10-31', '02:00', 'Europe/Zurich'), null);
});

test('two hours stay two real hours when the clocks change', () => {
  const night = listSlots({ days: ['2027-03-28'], from: '01:00', to: '05:00', every: 60, zone: 'Europe/Zurich' });
  const first = findMatches({ slots: night, people: [], length: 120 })[0]!;
  assert.equal(first.end.getTime() - first.start.getTime(), 2 * 60 * 60 * 1000);
});

test('a time or date that cannot exist is refused', () => {
  assert.throws(
    () => listSlots({ days: ['2027-06-12'], from: '9h', to: '18:00', every: 60, zone: 'Europe/Zurich' }),
    RangeError,
  );
  assert.throws(() => toInstant('2027-02-31', '10:00', 'Europe/Zurich'), RangeError);
  assert.throws(() => findMatches({ slots, people: [], length: 0 }), RangeError);
});
