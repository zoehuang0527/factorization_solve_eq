import { levels, questions, parseRoot, matchesRoots } from './questions.mjs';

const $ = (id) => document.getElementById(id);
const levelButtons = document.querySelectorAll('[data-level][aria-pressed]');
const questionIds = new Set(questions.map(({ id }) => id));
const storageKey = 'math-practice:factorization:v1';
const inputs = [$('root-one'), $('root-two')];

let storageAvailable = true;
let solved = new Set(readLocal());
let pool = questions;
let position = Math.max(0, questions.findIndex(({ id }) => !solved.has(id)));
let cloud = null;

function readLocal() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(value) ? value.filter((id) => questionIds.has(id)) : [];
  } catch {
    storageAvailable = false;
    return [];
  }
}

function saveLocal() {
  try {
    const combined = new Set([...readLocal(), ...solved]);
    localStorage.setItem(storageKey, JSON.stringify([...combined]));
    solved = combined;
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
}

function renderProgress() {
  $('solved-count').textContent = solved.size;
  $('total-count').textContent = `/ ${questions.length} 題答對`;
  $('percentage').textContent = `${Math.round(100 * solved.size / questions.length)}%`;
  $('progress').max = questions.length;
  $('progress').value = solved.size;
  $('save-status').textContent = cloud?.status ||
    (storageAvailable ? '進度儲存在此瀏覽器' : '進度僅保留在目前分頁');
}

function math(parent, expression) {
  const parts = expression.split('x');
  parent.append(parts[0]);
  for (const part of parts.slice(1)) {
    const variable = document.createElement('i');
    variable.textContent = 'x';
    parent.append(variable, part);
  }
}

function renderSolution(question) {
  const title = document.createElement('strong');
  title.textContent = '解題過程';
  const steps = document.createElement('ol');
  const rows = [
    ...(question.standard ? [['先整理成右邊等於 0', question.standard]] : []),
    ['分解左式', question.factorization],
    ['利用零乘積性質', question.zeroFactors],
    ['求出所有的解', question.roots.map((root) => `x = ${root}`).join(' 或 ')],
  ];
  for (const [label, expression] of rows) {
    const step = document.createElement('li');
    const formula = document.createElement('span');
    formula.className = 'math';
    math(formula, expression);
    step.append(`${label}：`, formula);
    steps.append(step);
  }
  $('solution').replaceChildren(title, steps);
}

function setPanel(id, open) {
  const button = $(`${id}-toggle`);
  const label = id === 'hint' ? ['顯示提示', '收起提示'] : ['查看詳解', '收起詳解'];
  $(id).hidden = !open;
  button.setAttribute('aria-expanded', String(open));
  button.lastChild.textContent = label[Number(open)];
}

function setFeedback(message = '', kind = '') {
  $('feedback').className = `feedback ${kind}`.trim();
  $('feedback').textContent = message;
}

function renderQuestion() {
  const question = pool[position];
  const single = question.roots.length === 1;
  $('difficulty').textContent = levels[question.level];
  $('difficulty').dataset.level = question.level;
  $('question-number').textContent = `第 ${position + 1} / ${pool.length} 題`;
  $('equation').replaceChildren();
  const equation = document.createElement('span');
  math(equation, question.equation);
  $('equation').append(equation);
  $('answer-form').reset();
  inputs.forEach((input) => input.removeAttribute('aria-invalid'));
  inputs[0].previousElementSibling.textContent = single ? '𝑥 =' : '𝑥₁ =';
  inputs[0].placeholder = single ? '輸入重根' : '第一個解';
  inputs[0].setAttribute('aria-label', single ? '重根' : '第一個解');
  $('second-field').hidden = single;
  inputs[1].disabled = single;
  $('answer-help').textContent = single
    ? '本題有一個重根，可輸入整數、小數或分數。'
    : '兩個解的順序不限，可輸入整數、小數或分數（如 1/2）。';
  $('hint').textContent = question.hint;
  renderSolution(question);
  setPanel('hint', false);
  setPanel('solution', false);
  setFeedback();
  $('previous').disabled = position === 0;
  $('next').disabled = position === pool.length - 1;
}

for (const button of levelButtons) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const { level } = button.dataset;
    pool = level === 'all' ? questions : questions.filter((question) => question.level === level);
    position = Math.max(0, pool.findIndex(({ id }) => !solved.has(id)));
    for (const tab of levelButtons) tab.setAttribute('aria-pressed', String(tab === button));
    renderQuestion();
  });
}

for (const [id, offset] of [['previous', -1], ['next', 1]]) {
  $(id).addEventListener('click', () => {
    position += offset;
    renderQuestion();
    $('question-title').focus({ preventScroll: true });
  });
}

for (const id of ['hint', 'solution']) {
  $(`${id}-toggle`).addEventListener('click', () => setPanel(id, $(id).hidden));
}

$('answer-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const question = pool[position];
  const activeInputs = inputs.slice(0, question.roots.length);
  const answers = activeInputs.map((input) => parseRoot(input.value));
  activeInputs.forEach((input, index) => input.setAttribute('aria-invalid', String(!answers[index])));
  const invalid = answers.indexOf(null);
  if (invalid !== -1) {
    setFeedback('請填入有效的整數、小數或分數。分母不可為 0。', 'error');
    activeInputs[invalid].focus();
    return;
  }
  if (!matchesRoots(answers, question.roots)) {
    setFeedback('答案還不正確。試著把每個解代回原式，或打開提示再試一次。', 'error');
    return;
  }
  solved.add(question.id);
  saveLocal();
  renderProgress();
  cloud?.sync();
  setFeedback(
    solved.size === questions.length ? '答對了！你已完成全部題目。' : '答對了！你找出了這個方程式的所有解。',
    'success',
  );
});

for (const input of inputs) {
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    setFeedback();
  });
}

function renderView() {
  const isLesson = location.hash === '#lesson';
  $('practice').hidden = isLesson;
  $('lesson').hidden = !isLesson;
  for (const link of document.querySelectorAll('.primary-nav a')) {
    if (link.hash === (isLesson ? '#lesson' : '#practice')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

window.addEventListener('hashchange', () => {
  renderView();
  window.scrollTo(0, 0);
});
window.addEventListener('storage', (event) => {
  if (event.key !== storageKey) return;
  for (const id of readLocal()) solved.add(id);
  renderProgress();
  cloud?.sync();
});

renderView();
renderQuestion();
renderProgress();

async function connectCloud() {
  try {
    const { openCloudProgress } = await import('./firebase-progress.mjs');
    cloud = await openCloudProgress({
      readSolved: () => [...solved],
      mergeSolved: (ids) => {
        for (const id of ids) {
          if (questionIds.has(id)) solved.add(id);
        }
        saveLocal();
        renderProgress();
      },
      onStatus: () => renderProgress(),
    });
    renderProgress();
    cloud.sync();
  } catch {
    $('save-status').textContent = storageAvailable
      ? '雲端暫未連線，進度儲存在此瀏覽器'
      : '雲端暫未連線，進度僅保留在目前分頁';
  }
}

if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
  connectCloud();
}
