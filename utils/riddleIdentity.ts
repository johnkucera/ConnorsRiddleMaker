import riddles from '../data/riddles.json';

const firstIdByQuestion = new Map<string, string>();
const scoringIds = new Map<string, string>();

for (const { id, question } of riddles) {
  const key = question.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const firstId = firstIdByQuestion.get(key) ?? id;
  firstIdByQuestion.set(key, firstId);
  scoringIds.set(id, firstId);
}

export function riddleScoringId(id: string) {
  return scoringIds.get(id) ?? id;
}
