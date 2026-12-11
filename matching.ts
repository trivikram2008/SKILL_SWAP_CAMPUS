import type { UserSkill } from "../types";
// Matching rules (documented): exact skill-name match after lowercasing/trimming.
// Mutual = they teach something I want AND I teach something they want. Otherwise one-way = "Potential match".
// Score = 50 points per direction that matches (max 100); no other factors.
const norm = (s: string) => s.trim().toLowerCase();
export interface MatchResult { kind: "mutual" | "potential" | "none"; score: number; theyTeachMe: string[]; iTeachThem: string[]; explanation: string; }
export function computeMatch(mine: UserSkill[], theirs: UserSkill[]): MatchResult {
  const names = (l: UserSkill[], d: string) => l.filter(s => s.direction === d).map(s => s.skills.name);
  const myWant = names(mine, "learn"), myTeach = names(mine, "teach");
  const theirWant = new Set(names(theirs, "learn").map(norm)), theirTeach = new Set(names(theirs, "teach").map(norm));
  const theyTeachMe = myWant.filter(n => theirTeach.has(norm(n)));
  const iTeachThem = myTeach.filter(n => theirWant.has(norm(n)));
  const score = (theyTeachMe.length ? 50 : 0) + (iTeachThem.length ? 50 : 0);
  const kind = score === 100 ? "mutual" : score > 0 ? "potential" : "none";
  const parts: string[] = [];
  if (theyTeachMe.length) parts.push(`They can teach you ${theyTeachMe.join(", ")}`);
  if (iTeachThem.length) parts.push(`they want to learn ${iTeachThem.join(", ")} from you`);
  const explanation = parts.length ? parts.join(", and ") + "." : "No overlapping skills yet.";
  return { kind, score, theyTeachMe, iTeachThem, explanation };
}
