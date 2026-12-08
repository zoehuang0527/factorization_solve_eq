import { chooseQuestions, restoreQuestions, stages } from './questions.mjs?v=christmas';

const roundKey = 'math-practice:factorization:round:v2';
const recentKey = 'math-practice:factorization:recent:v2';
export const historyPrefix = 'math-practice:factorization:history:v2:';
const legacyKey = 'math-practice:factorization:v1';
const levels = stages.map(({ level }) => level);

function read(store, key) {
  try {
    return JSON.parse(window[store].getItem(key));
  } catch {
    return null;
  }
}

function write(store, key, value) {
  try {
    window[store].setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function newRound(previous) {
  const lastSelection = read('localStorage', recentKey);
  const previousQuestions = previous ?? restoreQuestions(lastSelection) ?? [];
  const selection = chooseQuestions(previousQuestions.map(({ equation }) => equation));
  write('localStorage', recentKey, selection);
  return { id: crypto.randomUUID(), at: Date.now(), selection, questions: restoreQuestions(selection), solved: [], position: 0, bossStep: 0 };
}

export function loadRound() {
  const saved = read('sessionStorage', roundKey);
  const navigation = performance.getEntriesByType('navigation')[0];
  if (!saved || navigation?.type === 'navigate') return newRound();
  const questions = restoreQuestions(saved.selection);
  if (!questions || !validRoundId(saved.id) || !Number.isSafeInteger(saved.at)) return newRound();
  const ids = new Set(questions.map(({ id }) => id));
  const solved = Array.isArray(saved.solved) ? saved.solved.filter((id) => ids.has(id)) : [];
  const position = Number.isInteger(saved.position) && questions[saved.position] ? saved.position : 0;
  const bossStep = questions[position].boss && [0, 1, 2].includes(saved.bossStep) ? saved.bossStep : 0;
  return { id: saved.id, at: saved.at, selection: saved.selection, questions, solved, position, bossStep };
}

export function saveRound({ id, at, selection, solved, position, bossStep }) {
  return write('sessionStorage', roundKey, { id, at, selection, solved, position, bossStep });
}

function validRoundId(id) {
  return typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id);
}

export function readLegacy() {
  const saved = read('localStorage', legacyKey);
  return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string' && /^(basic|intermediate|challenge)-0[1-4]$/.test(id)) : [];
}

export function historyRecord(id, data) {
  if (!validRoundId(id) || !Number.isSafeInteger(data?.at) || !Array.isArray(data.levels)) return null;
  const cleared = levels.filter((level) => data.levels.includes(level));
  if (!cleared.length) return null;
  return { id, at: data.at, levels: cleared };
}

export function readHistory() {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(historyPrefix))
      .map((key) => historyRecord(key.slice(historyPrefix.length), read('localStorage', key)))
      .filter(Boolean);
  } catch {
    return [];
  }
}

export function mergeHistory(history, records) {
  for (const record of records) {
    const existing = history.get(record.id);
    const cleared = levels.filter((level) => record.levels.includes(level) || existing?.levels.includes(level));
    const at = Math.min(record.at, existing?.at ?? record.at);
    if (existing?.levels.length === cleared.length && existing.at === at) continue;
    const merged = { id: record.id, at, levels: cleared };
    history.set(record.id, merged);
    const key = historyPrefix + record.id;
    const stored = historyRecord(record.id, read('localStorage', key));
    if (stored?.at !== at || stored.levels.join() !== cleared.join()) write('localStorage', key, merged);
  }
}
