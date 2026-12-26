/** What one person said about one thing. "unanswered" means we don't know yet. */
export type Answer = 'yes' | 'maybe' | 'no' | 'unanswered';

/**
 * Combines several answers from the same person into one.
 *
 * The order of the checks is the whole rule:
 * 1. a single "no" decides it, whatever else they said
 * 2. a missing answer stays missing, it is never counted as a yes
 * 3. "maybe" weakens a yes
 */
export function combine(answers: Answer[]): Answer {
  if (answers.includes('no')) return 'no';
  if (answers.length === 0 || answers.includes('unanswered')) return 'unanswered';
  return answers.includes('maybe') ? 'maybe' : 'yes';
}
