/**
 * Priority for a response request. Three inputs, each turned into a 0 to 1
 * factor, then weighted. Every call returns its reasons so the number on
 * screen can always be read back to the facts that produced it.
 */
export interface PriorityInput {
  severity: number; // 1 to 5, as reported by the field
  people: number; // people affected, 0 when unknown
  hours: number; // hours already waited
}

export interface PriorityResult {
  score: number; // 0 to 99
  reasons: string[];
}

/** How much severity, crowd size and waiting time count; they add up to one. */
export const WEIGHTS = { severity: 0.45, people: 0.3, waiting: 0.25 } as const;

/** The crowd factor: more people affected, more weight, capped below one. */
export function peopleFactor(people: number): number {
  if (!Number.isFinite(people) || people <= 0) return 0.1;
  return Math.min(1, Math.log10(people + 1) / 3);
}

/** Score a disaster request, with the reasons behind the number. */
export function priorityScore({ severity, people, hours }: PriorityInput): PriorityResult {
  const sev = Math.min(5, Math.max(1, severity));
  const reasons: string[] = [];
  let score = 0;

  score += (sev / 5) * WEIGHTS.severity;
  reasons.push(`Severity ${sev} of 5`);

  const pf = peopleFactor(people);
  score += pf * WEIGHTS.people;
  if (people > 0) reasons.push(`${people} people affected`);

  const wait = Math.min(1, Math.max(0, hours) / 6);
  score += wait * WEIGHTS.waiting;
  if (hours > 0) reasons.push(`Waiting ${hours}h`);

  return { score: Math.round(Math.min(0.99, score) * 100), reasons };
}
