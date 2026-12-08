import { stages, parseRoot, matchesRoots, containsRoot } from './questions.mjs?v=christmas';
import { historyPrefix, loadRound, mergeHistory, newRound, readHistory, readLegacy, saveRound } from './round-progress.mjs';

const $ = (id) => document.getElementById(id);
const inputs = [$('root-one'), $('root-two')];
const mapNodes = new Map();
const mapStages = [];
const history = new Map(readHistory().map((record) => [record.id, record]));
const legacy = new Set(readLegacy());
let round = loadRound();
let route = round.questions;
let stageQuestions = stages.map(({ level }) => route.filter((question) => question.level === level));
let solved = new Set(round.solved);
let position = round.position;
let bossStep = round.bossStep;
let storageAvailable = saveRound(round);
let cloud = null;
let cloudUnavailable = false;

function persistRound() {
  round.solved = [...solved];
  round.position = position;
  round.bossStep = bossStep;
  storageAvailable = saveRound(round);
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
      const questionIndex = route.indexOf(question);
      const label = `${stage.name}第 ${step + 1} 題${question.boss ? '，頭目題' : ''}`;
      const node = document.createElement('button');
      node.type = 'button';
      node.className = question.boss ? 'map-node map-boss' : 'map-node';
      const star = document.createElement('span');
      star.className = 'map-star';
      star.setAttribute('aria-hidden', 'true');
      star.textContent = '★';
      const marker = document.createElement('span');
      marker.className = 'map-marker';
      marker.setAttribute('aria-hidden', 'true');
      marker.textContent = question.boss ? '✦' : String(step + 1);
      node.append(star, marker);
      node.addEventListener('click', () => showQuestion(questionIndex, true));
      mapNodes.set(question.id, { node, label });
      path.append(node);
    }
    card.append(header, skill, path);
    $('stage-map').append(card);
    mapStages.push({ card, count });
  }
}

function renderMap() {
  for (const [id, { node, label }] of mapNodes) {
    const complete = solved.has(id);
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
    count.textContent = total === completed ? '已通關' : `${completed} / ${total}`;
  }
}

function renderProgress() {
  renderMap();
  $('solved-count').textContent = solved.size;
  $('total-count').textContent = `/ ${route.length} 顆星`;
  $('percentage').textContent = `${Math.round(100 * solved.size / route.length)}%`;
  $('progress').max = route.length;
  $('progress').value = solved.size;

  const records = [...history.values()];
  const legacyCleared = stageQuestions.filter((pool) => pool.every(({ id }) => legacy.has(id))).length;
  const completed = records.filter(({ levels }) => levels.length === stages.length).length;
  const ribbons = records.reduce((total, { levels }) => total + levels.length, legacyCleared);
  $('round-history').textContent = `${completed + Number(legacyCleared === stages.length)} 輪全通關 · ${ribbons} 關已完成`;
  $('legacy-progress').hidden = legacy.size === 0;
  $('legacy-progress').textContent = `原版題庫已答對 ${legacy.size} 題`;

  const localStatus = storageAvailable ? '重新整理會保留本輪題目' : '本輪僅保留在目前頁面';
  $('save-status').textContent = cloud?.status ||
    (cloudUnavailable ? '雲端暫未連線，本輪仍可練習' : localStatus);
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
      persistRound();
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
    persistRound();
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
  persistRound();
  const stageCleared = !wasSolved && stageQuestions[stageIndex].every(({ id }) => solved.has(id));
  if (stageCleared) {
    const levels = [stages[stageIndex].level];
    mergeHistory(history, [{ id: round.id, at: round.at, levels }]);
    cloud?.sync();
  }
  renderProgress();
  if (stageCleared && solved.size === route.length) {
    setFeedback('十二顆星全亮了！三條彩帶都已點亮。', 'success');
  } else if (stageCleared) {
    const stage = stages[stageIndex];
    setFeedback(`${stage.name}通關！四顆星都亮了。${stage.cleared}`, 'success');
  } else {
    setFeedback(question.boss ? '頭目題答對了！又點亮一顆星。' : '答對了！點亮一顆星。', 'success');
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
$('new-round').addEventListener('click', () => {
  round = newRound(route);
  route = round.questions;
  stageQuestions = stages.map(({ level }) => route.filter((question) => question.level === level));
  solved = new Set();
  position = 0;
  bossStep = 0;
  persistRound();
  renderQuestion();
  renderProgress();
  $('question-title').focus({ preventScroll: true });
});

window.addEventListener('storage', (event) => {
  if (!event.key?.startsWith(historyPrefix)) return;
  mergeHistory(history, readHistory());
  renderProgress();
  cloud?.sync();
});

buildMap();
renderView();
renderQuestion();
renderProgress();

async function connectCloud() {
  try {
    const { openCloudProgress } = await import('./firebase-progress.mjs?v=christmas');
    cloud = await openCloudProgress({
      readHistory: () => [...history.values()],
      onHistory: (records) => mergeHistory(history, records),
      onLegacy: (ids) => {
        for (const id of ids) {
          if (/^(basic|intermediate|challenge)-0[1-4]$/.test(id)) legacy.add(id);
        }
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
