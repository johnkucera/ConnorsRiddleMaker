import type { Riddle } from '../constants/types';

const numbers: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6',
  seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12',
};

const irregularPlurals: Record<string, string> = {
  child: 'children', echo: 'echoes', foot: 'feet', goose: 'geese', mouse: 'mice', person: 'people', tooth: 'teeth',
};

const keyboard = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const exactWords = new Set(['no', 'not', 'none', 'never', 'all', 'only', 'first', 'last', 'more', 'less', 'same', 'before', 'after', 'inside', 'outside']);
const optionalLead = /^(?:at|on|in|by|from|with|because) /;

function normalizeAnswer(value: string) {
  const normalized = value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/['’]/g, '')
    .replace(/&/g, ' and ')
    .replace(/\b\d{1,3}(?:,\d{3})+\b/g, number => number.replace(/,/g, ''));

  return (normalized.match(/-?\d+(?:\.\d+)?(?:st|nd|rd|th)?|[\p{L}\p{N}]+/gu) ?? [])
    .map(word => Object.prototype.hasOwnProperty.call(numbers, word) ? numbers[word] : word)
    .join(' ')
    .replace(/^(?:(?:um|uh|well|maybe|i (?:think|guess|believe)(?: that)?|(?:the|my) (?:answer|guess) is|it is|its|is it|could it be) )+/, '')
    .replace(/ (?:i think|i guess|maybe)$/, '')
    .replace(/^(a |an |the |my |your )/, '')
    .replace(/^(at|on|in|by|from|with|because) (?:a|an|the|my|your) /, '$1 ')
    .replace(/\b(\d+) point (\d+)\b/g, '$1.$2')
    .replace(/^number (?=\d+$)/, '');
}

function answerForms(answer: string) {
  const [shortAnswer] = answer.split(/\s+[—–]\s+/u);
  const options = shortAnswer.includes('?') ? [answer] : [answer, ...shortAnswer.split(/\s+or\s+/i)];
  return options.flatMap(option => {
    const normalized = normalizeAnswer(option);
    const withoutLead = normalized.replace(optionalLead, '');
    return normalized === withoutLead ? [normalized] : [normalized, withoutLead];
  });
}

function pluralOf(word: string) {
  if (Object.prototype.hasOwnProperty.call(irregularPlurals, word)) return irregularPlurals[word];
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  if (/(?:ch|sh|s|x|z)$/.test(word)) return `${word}es`;
  return `${word}s`;
}

function areInflections(first: string, second: string) {
  return first.length >= 3 && second.length >= 3 && (pluralOf(first) === second || pluralOf(second) === first);
}

function singularForms(word: string) {
  const irregular = Object.keys(irregularPlurals).find(singular => irregularPlurals[singular] === word);
  if (irregular) return [irregular];
  if (!word.endsWith('s')) return [];

  const candidates = [word.slice(0, -1), word.slice(0, -2)];
  if (word.endsWith('ies')) candidates.push(`${word.slice(0, -3)}y`);
  return candidates.filter(singular => singular.length >= 3 && pluralOf(singular) === word);
}

function nearbyKeys(first: string, second: string) {
  const firstRow = keyboard.findIndex(row => row.includes(first));
  const secondRow = keyboard.findIndex(row => row.includes(second));
  return firstRow >= 0 && secondRow >= 0 && Math.abs(firstRow - secondRow) <= 1
    && Math.abs(keyboard[firstRow].indexOf(first) - keyboard[secondRow].indexOf(second)) <= 1;
}

function isLikelyTypo(guess: string, expected: string) {
  if (guess.length < 4 || expected.length < 4 || Math.abs(guess.length - expected.length) > 1) return false;

  let index = 0;
  while (index < guess.length && guess[index] === expected[index]) index += 1;

  if (guess.length === expected.length) {
    const swapped = guess[index] === expected[index + 1] && guess[index + 1] === expected[index]
      && guess.slice(index + 2) === expected.slice(index + 2);
    const adjacentKey = expected.length >= 5 && nearbyKeys(guess[index], expected[index])
      && guess.slice(index + 1) === expected.slice(index + 1);
    return swapped || adjacentKey;
  }

  if (expected.length < 5) return false;
  const [shorter, longer] = guess.length < expected.length ? [guess, expected] : [expected, guess];
  return shorter.slice(index) === longer.slice(index + 1);
}

function hasSpellingSlip(guess: string, answer: string) {
  const guesses = [guess, ...singularForms(guess)];
  const answers = [answer, ...singularForms(answer)];
  return guesses.some(form => answers.some(expected => isLikelyTypo(form, expected)));
}

function matchCost(guess: string, answer: string) {
  if (guess === answer) return 0;
  const guessWords = guess.split(' ');
  const answerWords = answer.split(' ');
  if (guessWords.length !== answerWords.length) return Infinity;

  let inflections = 0;
  let typo = false;
  for (const [index, expected] of answerWords.entries()) {
    const word = guessWords[index];
    if (word === expected) continue;
    if (!/^[a-z]+$/.test(word) || !/^[a-z]+$/.test(expected) || exactWords.has(word) || exactWords.has(expected)) {
      return Infinity;
    }
    if (areInflections(word, expected)) {
      inflections += 1;
    } else if (!typo && hasSpellingSlip(word, expected)) {
      typo = true;
    } else {
      return Infinity;
    }
  }
  return inflections + (typo ? 2 : 0);
}

export function matchesRiddleAnswer(
  guess: string,
  riddle: Pick<Riddle, 'answer' | 'acceptedAnswers' | 'distractors'>,
  strict = false,
) {
  const normalizedGuess = normalizeAnswer(guess);
  if (!normalizedGuess) return false;

  const answers = [riddle.answer, ...(riddle.acceptedAnswers ?? [])].flatMap(answerForms);
  if (strict) {
    // Challenge guesses may swap two adjacent letters in one long word.
    return answers.some(answer => {
      if (answer === normalizedGuess) return true;
      if (answer.length !== normalizedGuess.length) return false;
      const start = [...answer].findIndex((char, index) => char !== normalizedGuess[index]);
      if (start < 0 || !/^[a-z]{2}$/.test(answer.slice(start, start + 2))) return false;
      const word = `${answer.slice(0, start).split(' ').at(-1)}${answer.slice(start).split(' ')[0]}`;
      return word.length >= 6 && normalizedGuess === (
        answer.slice(0, start) + answer[start + 1] + answer[start] + answer.slice(start + 2)
      );
    });
  }
  const bestMatch = Math.min(...answers.map(answer => matchCost(normalizedGuess, answer)));
  if (bestMatch === 0) return true;
  if (!Number.isFinite(bestMatch)) return false;

  // When a near match could also be one of the known wrong answers, leave the riddle open.
  return !riddle.distractors.flatMap(answerForms).some(wrong => matchCost(normalizedGuess, wrong) <= bestMatch);
}
