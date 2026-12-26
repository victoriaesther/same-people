# same-people

Finds the plan **the same people** said yes to.

"Everyone can do Saturday" and "everyone likes brunch" doesn't mean everyone can do brunch on Saturday. Most polls count the two separately and hope for the best. This small library checks each person first, then counts.

It's the matching rule behind [Scennari Plan](https://plan.scennari.com), my app that helps a group agree on a time and an idea with one link. The app itself is private, so I rewrote this part as a standalone project.

## Example

Three friends, two days, two ideas:

|      | Sat 11:00 | Sun 11:00 | Brunch | Museum |
| ---- | --------- | --------- | ------ | ------ |
| Mia  | yes       | yes       | no     | yes    |
| Alex | yes       | yes       | yes    | yes    |
| Lina | no        | yes       | yes    | yes    |

```
$ npm run example

Sunday, Museum: Mia, Alex, Lina (everyone)
Saturday, Museum: Mia, Alex
Sunday, Brunch: Alex, Lina
Saturday, Brunch: Alex
```

Two people can make Saturday and two people want brunch, but only Alex is in both groups. Looking at the totals alone would have hidden that.

## Use it

```ts
import { findMatches, listSlots } from './src/index.ts';

const slots = listSlots({
  days: ['2027-06-12', '2027-06-13'],
  from: '11:00',
  to: '14:00',
  every: 60,
  zone: 'Europe/Zurich',
});

const [best] = findMatches({ slots, people, length: 120, ideas: ['Brunch', 'Museum'] });
// best.yes, best.maybe, best.no and best.unanswered are lists of names
```

## The rules

- **One no decides it.** Whatever else that person said.
- **No reply is not a yes.** It's shown as unanswered, so nobody celebrates too early.
- **A two-hour plan needs two free hours in a row.** For the same person.
- **One person is not a group.** `everyone` needs at least two people.

## A decision I made: clock changes

In Zurich, 02:00 on 28 March 2027 doesn't exist, and 02:00 on 31 October 2027 happens twice. Many date libraries quietly pick one for you. I'd rather not offer that hour at all: losing one slot in the middle of the night costs nothing, and sending half a group at the wrong time does.

## What it doesn't do

It compares fixed slots, so it doesn't read calendars or suggest times nobody was asked about. It also checks every slot, idea and person. That's simple and quick for a group of friends or a team, and not meant for thousands of people.

## Run it

Needs Node 22.18 or newer. Nothing is installed to use it: the only packages are for checking types.

```
npm install
npm test
npm run check
```

Made by [Victoria Esther](https://victoriaesther.com). MIT licence.
