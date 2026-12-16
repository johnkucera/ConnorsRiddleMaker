import type { Riddle } from './types';

const questions = [
  { name: 'alibi', category: 'words', question: 'I can defend you without saying a word. To be useful, I must put you somewhere else. What am I?', answer: 'An alibi' },
  { name: 'symmetry', category: 'math', question: 'Draw a line down my middle. One side could look at the other and think it was seeing a reflection. What am I?', answer: 'Symmetry', acceptedAnswers: ['Mirror symmetry', 'Reflection symmetry'] },
  { name: 'hemisphere', category: 'science', question: 'Split a globe into two equal pieces. What is either three-dimensional half called?', answer: 'A hemisphere' },
  { name: 'minute', category: 'math', question: 'My clock shows 6:00. The minute hand moves exactly one quarter of the way around. How many minutes passed?', answer: '15 minutes', acceptedAnswers: ['15', 'Fifteen minutes', 'Fifteen'] },
  { name: 'punctuation', category: 'words', question: 'I can turn “Let’s eat Grandma” into an invitation for Grandma to join dinner. What mark am I?', answer: 'A comma' },
  { name: 'conductor', category: 'science', question: 'Copper welcomes the flow of electric charge. What do you call a material that lets it pass easily?', answer: 'A conductor', acceptedAnswers: ['An electrical conductor'] },
  { name: 'three', category: 'math', question: 'I’m an odd prime number. Add me to myself and then add me once more. The result is nine. What number am I?', answer: 'Three' },
  { name: 'antonym', category: 'words', question: 'If “shallow” and “deep” were playing opposite teams in a word game, what would one be to the other?', answer: 'An antonym', acceptedAnswers: ['Antonyms'] },
  { name: 'capacitor', category: 'science', question: 'Two plates sit close together with insulation between them. One collects positive charge and the other negative charge. What device am I?', answer: 'A capacitor' },
  { name: 'numerator', category: 'math', question: 'I sit above a fraction bar and tell you how many parts you have. What’s my name?', answer: 'The numerator' },
  { name: 'seismograph', category: 'science', question: 'An earthquake shakes the ground and I draw a record of the shaking. What instrument am I?', answer: 'A seismograph', acceptedAnswers: ['Seismometer'] },
  { name: 'anagram', category: 'words', question: 'I rearrange every letter in “silent” to make “listen.” What is one of those words in relation to the other?', answer: 'An anagram' },
  { name: 'equinox', category: 'space', question: 'Twice a year the Sun passes directly over Earth’s equator. Around then, day and night are nearly the same length. What is that event called?', answer: 'An equinox' },
  { name: 'perimeter', category: 'math', question: 'A tiny ant walks once around all four edges of a rectangle. The distance it traveled has a geometry name. What is it?', answer: 'The perimeter' },
  { name: 'photosynthesis', category: 'nature', question: 'I turn sunlight, water, and carbon dioxide into sugar inside a leaf. What process am I?', answer: 'Photosynthesis' },
  { name: 'hyphen', category: 'words', question: 'I’m the short mark that joins the words in “well-known.” My longer cousins often separate parts of a sentence. What am I?', answer: 'A hyphen' },
  { name: 'erosion', category: 'nature', question: 'A stream carries little pieces of rock away over many years. What is that wearing away and movement called?', answer: 'Erosion' },
  { name: 'circumference', category: 'math', question: 'A wheel leaves a mark on the pavement after one full turn without sliding. What measurement of the wheel equals that distance?', answer: 'The circumference' },
  { name: 'metamorphosis', category: 'animals', question: 'A tadpole grows legs, loses its tail, and becomes a frog. What’s the name of that big body change?', answer: 'Metamorphosis' },
  { name: 'ellipsis', category: 'words', question: 'I have exactly three little dots in a row. I can show a pause or that part of a quote has been left out. What am I?', answer: 'An ellipsis' },
] satisfies Array<Pick<Riddle, 'category' | 'question' | 'answer' | 'acceptedAnswers'> & { name: string }>;

export const challengeRiddles: Riddle[] = questions.map(({ name, ...riddle }) => ({
  ...riddle,
  id: `challenge-${name}`,
  difficulty: 'tricky',
  style: 'lateral',
  emoji: '⚡',
  hints: [],
  distractors: [],
}));

export const challengesById = new Map(challengeRiddles.map(riddle => [riddle.id, riddle]));

export function challengeInterval() {
  return 5 + Math.floor(Math.random() * 16);
}
