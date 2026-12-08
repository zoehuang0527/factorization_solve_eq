import { stages, questions, parseRoot, matchesRoots, containsRoot } from './questions.mjs';

const $ = (id) => document.getElementById(id);
const questionIds = new Set(questions.map(({ id }) => id));
const stageQuestions = stages.map(({ level }) => questions
  .filter((question) => question.level === level)
  .sort((a, b) => Number(Boolean(a.boss)) - Number(Boolean(b.boss))));
const route = stageQuestions.flat();
const mapNodes = new Map();
const mapStages = [];
const storageKey = 'math-practice:factorization:v1';
const inputs = [$('root-one'), $('root-two')];

let storageAvailable = true;
let solved = new Set(readLocal());
let position = Math.max(0, route.findIndex(({ id }) => !solved.has(id)));
let bossStep = 0;
let cloud = null;
let cloudUnavailable = false;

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

function buildMap() {
  for (const [index, stage] of stages.entries()) {
    const card = document.createElement('section');
    card.className = 'stage';
    card.dataset.level = stage.level;

    const header = document.createElement('div');
    header.className = 'stage-heading';
    const number = document.createElement('span');
    number.className = 'stage-number';
    number.textContent = stage.name;
    const title = document.createElement('h3');
    title.textContent = stage.title;
    const count = document.createElement('span');
    count.className = 'stage-count';
    header.append(number, title, count);

    const skill = document.createElement('p');
    skill.className = 'stage-skill';
    skill.textContent = stage.skill;

    const path = document.createElement('div');
    path.className = 'stage-path';
    for (const [step, question] of stageQuestions[index].entries()) {
      const label = `${stage.name}第 ${step + 1} 題${question.boss ? '，頭目題' : ''}`;
      const node = document.createElement('button');
      node.type = 'button';
      node.className = question.boss ? 'map-node map-boss' : 'map-node';
      node.addEventListener('click', () => showQuestion(route.indexOf(question), true));
      mapNodes.set(question.id, { node, label, symbol: question.boss ? '◆' : String(step + 1) });
      path.append(node);
    }
    card.append(header, skill, path);
    $('stage-map').append(card);
    mapStages.push({ card, count });
  }
}

function renderMap() {
  for (const [id, { node, label, symbol }] of mapNodes) {
    const complete = solved.has(id);
    node.textContent = complete ? '✓' : symbol;
    node.classList.toggle('is-solved', complete);
    node.setAttribute('aria-label', complete ? `${label}，已答對` : label);
    node.title = node.getAttribute('aria-label');
    if (id === route[position].id) node.setAttribute('aria-current', 'step');
    else node.removeAttribute('aria-current');
  }
  for (const [index, { card, count }] of mapStages.entries()) {
    const total = stageQuestions[index].length;
    const completed = stageQuestions[index].filter(({ id }) => solved.has(id)).length;
    card.classList.toggle('is-current', stages[index].level === route[position].level);
    card.classList.toggle('is-cleared', total === completed);
    count.textContent = total === completed ? '已通關' : `${completed}/${total}`;
  }
}

function renderProgress() {
  renderMap();
  $('solved-count').textContent = solved.size;
  $('total-count').textContent = `/ ${questions.length} 題答對`;
  $('percentage').textContent = `${Math.round(100 * solved.size / questions.length)}%`;
  $('progress').max = questions.length;
  $('progress').value = solved.size;
  const localStatus = storageAvailable ? '進度儲存在此瀏覽器' : '進度僅保留在目前分頁';
  $('save-status').textContent = cloud?.status ||
    (cloudUnavailable ? `雲端暫未連線，${localStatus}` : localStatus);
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

function renderBoss(question) {
  const active = Boolean(question.boss);
  const choosing = active && bossStep < 2;
  $('boss-badge').hidden = !active;
  $('boss-steps').hidden = !active;
  $('boss-choice').hidden = !choosing;
  $('root-fields').hidden = choosing;
  $('root-fields').disabled = choosing;
  $('check-answer').hidden = choosing;
  if (!active) {
    $('hint').textContent = question.hint;
    return;
  }

  const prompts = ['整理方程式', '因式分解', '求出所有的解'];
  const standard = question.standard ?? question.equation;
  const completed = [standard, question.factorization];
  $('boss-steps').replaceChildren();
  for (const [index, title] of prompts.entries()) {
    const step = document.createElement('li');
    const number = document.createElement('span');
    number.className = 'boss-step-number';
    number.textContent = index < bossStep ? '✓' : String(index + 1);
    number.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = title;
    step.append(number, label);
    if (index < bossStep) {
      step.className = 'is-solved';
      const formula = document.createElement('span');
      formula.className = 'math boss-result';
      math(formula, completed[index]);
      step.append(formula);
    } else if (index === bossStep) {
      step.setAttribute('aria-current', 'step');
    }
    $('boss-steps').append(step);
  }

  const hints = [
    question.standard ? '先展開括號（如果有），再把右邊的項移到左邊。移項時記得變號。'
      : '原式右邊已等於 0，可以保留原式，直接進到因式分解。',
    question.hint,
    `讓各因式分別等於 0：${question.zeroFactors}。`,
  ];
  $('hint').textContent = hints[bossStep];
  if (!choosing) return;

  const options = bossStep === 0 ? question.boss.standardOptions : question.boss.factorOptions;
  $('boss-prompt').textContent = bossStep === 0
    ? '哪一個式子與原式等價，而且右邊等於 0？'
    : '哪一個乘積展開後會得到整理過的左式？';
  $('boss-options').replaceChildren();
  for (const option of options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'boss-option math';
    math(button, option);
    button.addEventListener('click', () => {
      const expected = bossStep === 0 ? standard : question.factorization;
      if (option !== expected) {
        setFeedback(bossStep === 0
          ? '再核對一次各項的正負號，以及移項後是否保留了原本所有的解。'
          : '試著把括號乘開，比對二次項、一次項和常數項。', 'error');
        return;
      }
      bossStep += 1;
      renderBoss(question);
      setPanel('hint', false);
      setFeedback('這一步正確，繼續下一步。', 'success');
      if (bossStep < 2) $('boss-options').firstElementChild.focus();
      else inputs[0].focus();
    });
    $('boss-options').append(button);
  }
}

function renderQuestion() {
  const question = route[position];
  const stageIndex = stages.findIndex(({ level }) => question.level === level);
  const stage = stages[stageIndex];
  const pool = stageQuestions[stageIndex];
  const single = question.roots.length === 1;
  $('difficulty').textContent = `${stage.name}・${stage.title}`;
  $('difficulty').dataset.level = question.level;
  $('question-number').textContent = `第 ${pool.indexOf(question) + 1} / ${pool.length} 題`;
  $('question-title').textContent = question.boss ? '一步一步解開方程式' : '用因式分解法解下列方程式';
  const equation = document.createElement('span');
  math(equation, question.equation);
  $('equation').replaceChildren(equation);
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
  renderBoss(question);
  renderSolution(question);
  setPanel('hint', false);
  setPanel('solution', false);
  setFeedback();
  $('previous').disabled = position === 0;
  $('next').disabled = position === route.length - 1;
  $('next').firstChild.textContent = question.boss && position < route.length - 1 ? '下一關' : '下一題';
}

function showQuestion(index, fromMap = false) {
  if (index !== position) {
    position = index;
    bossStep = 0;
    renderQuestion();
    renderMap();
  }
  $('question-title').focus({ preventScroll: !fromMap });
}

for (const [id, offset] of [['previous', -1], ['next', 1]]) {
  $(id).addEventListener('click', () => showQuestion(position + offset));
}

for (const id of ['hint', 'solution']) {
  $(`${id}-toggle`).addEventListener('click', () => setPanel(id, $(id).hidden));
}

$('answer-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const question = route[position];
  if (question.boss && bossStep < 2) return;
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
    const partial = question.roots.length > 1 && containsRoot(answers, question.roots);
    setFeedback(partial
      ? '你已找到其中一個解，再看看另一個因式。'
      : '試著把答案代回原式，或打開提示再試一次。', 'error');
    return;
  }
  const stageIndex = stages.findIndex(({ level }) => question.level === level);
  const wasSolved = solved.has(question.id);
  solved.add(question.id);
  saveLocal();
  renderProgress();
  cloud?.sync();
  const stageCleared = !wasSolved && stageQuestions[stageIndex].every(({ id }) => solved.has(id));
  if (stageCleared && solved.size === questions.length) {
    setFeedback(`三關全破！${stages[stageIndex].cleared}`, 'success');
  } else if (stageCleared) {
    setFeedback(`${stages[stageIndex].name}通關！${stages[stageIndex].cleared}`, 'success');
  } else {
    setFeedback(question.boss ? '頭目題答對了！這一格已點亮。' : '答對了！這一格已點亮。', 'success');
  }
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

buildMap();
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
  } catch (error) {
    console.warn('Firebase 進度同步初始化失敗', error.code ?? error.name);
    cloudUnavailable = true;
    renderProgress();
  }
}

if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
  connectCloud();
}
