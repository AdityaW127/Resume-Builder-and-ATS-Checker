import { normalizeForMatch } from './text';

export const LEVELS: { rank: number; label: string }[] = [
  { rank: 1, label: 'Diploma / secondary' },
  { rank: 2, label: "Bachelor's degree" },
  { rank: 3, label: "Master's degree" },
  { rank: 4, label: 'Doctorate' },
];
export const levelOf = (rank: number) => LEVELS.find((l) => l.rank === rank)!;

/** Detects every degree level mentioned in `text`; returns the ranks found (1 diploma .. 4 doctorate). */
export function degreeRanks(text: string): number[] {
  const t = normalizeForMatch(text);
  const ranks: number[] = [];
  if (/\b(ph\.?\s?d|doctorate|doctoral)\b/.test(t)) ranks.push(4);
  if (/\b(master'?s|masters degree|master of|m\.?\s?tech|mca|mba|m\.?\s?sc|m\.?\s?com)\b/.test(t) || /\b(M\.?E|M\.?S|M\.?A)\b/.test(text)) ranks.push(3);
  if (/\b(bachelor'?s?|b\.?\s?tech|b\.?\s?sc|bca|bba|b\.?\s?com|undergraduate degree|graduate degree|university degree|college degree|degree in)\b/.test(t) || /\b(B\.?E|B\.?S|B\.?A)\b/.test(text)) ranks.push(2);
  if (/\b(diploma|hsc|ssc|higher secondary|high school|secondary school|12th|10th|intermediate)\b/.test(t)) ranks.push(1);
  return ranks;
}
