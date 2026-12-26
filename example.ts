import { findMatches, listSlots } from './src/index.ts';

const slots = listSlots({
  days: ['2027-06-12', '2027-06-13'],
  from: '11:00',
  to: '12:00',
  every: 60,
  zone: 'Europe/Zurich',
});

const people = [
  {
    name: 'Mia',
    times: { '2027-06-12 11:00': 'yes', '2027-06-13 11:00': 'yes' },
    ideas: { Brunch: 'no', Museum: 'yes' },
  },
  {
    name: 'Alex',
    times: { '2027-06-12 11:00': 'yes', '2027-06-13 11:00': 'yes' },
    ideas: { Brunch: 'yes', Museum: 'yes' },
  },
  { name: 'Lina', times: { '2027-06-13 11:00': 'yes' }, ideas: { Brunch: 'yes', Museum: 'yes' } },
] as const;

for (const match of findMatches({ slots, people: [...people], length: 60, ideas: ['Brunch', 'Museum'] })) {
  const day = match.start.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'Europe/Zurich' });
  console.log(`${day}, ${match.idea}: ${match.yes.join(', ') || 'nobody'}${match.everyone ? ' (everyone)' : ''}`);
}
