export const stages = [
  { level: 'basic', name: '第一關', title: '找出因式', skill: '辨認公因式與平方差', cleared: '你已能用因式分解找出方程式的解。' },
  { level: 'intermediate', name: '第二關', title: '讓右邊歸零', skill: '練習移項與化簡', cleared: '你已能先移項，再用零乘積性質求解。' },
  { level: 'challenge', name: '第三關', title: '破解方程式', skill: '挑戰分數解與重根', cleared: '你已能用因式分解處理分數解和重根。' },
];

const powers = ['x²', 'x', ''];

function polynomial(coefficients) {
  let result = '';
  for (const [index, coefficient] of coefficients.entries()) {
    if (!coefficient) continue;
    const power = powers[index];
    const magnitude = Math.abs(coefficient);
    const term = (power && magnitude === 1 ? '' : String(magnitude)) + power;
    const sign = result ? (coefficient < 0 ? ' − ' : ' + ') : (coefficient < 0 ? '−' : '');
    result += sign + term;
  }
  return result || '0';
}

const linear = ([a, b]) => polynomial([0, a, b]);

function coefficients([a, b], [c, d]) {
  return [a * c, a * d + b * c, b * d];
}

function root([a, b]) {
  let divisor = a;
  let remainder = Math.abs(b);
  while (remainder) [divisor, remainder] = [remainder, divisor % remainder];
  const numerator = -b / divisor;
  const denominator = a / divisor;
  return (numerator < 0 ? '−' : '') + Math.abs(numerator) + (denominator === 1 ? '' : `/${denominator}`);
}

function factorText(left, right) {
  return left[0] === right[0] && left[1] === right[1]
    ? `(${linear(left)})²`
    : `${left[0] === 1 && left[1] === 0 ? 'x' : `(${linear(left)})`}(${linear(right)})`;
}

function options(correct, alternatives, offset) {
  const choices = [correct, ...alternatives];
  const shift = offset % choices.length;
  return [...choices.slice(shift), ...choices.slice(0, shift)];
}

function question(left, right, hint, original, bossOffset) {
  const [a, b, c] = coefficients(left, right);
  const standard = `${polynomial([a, b, c])} = 0`;
  const equation = original ?? standard;
  const factorization = `${factorText(left, right)} = 0`;
  const uniqueFactors = root(left) === root(right) ? [left] : [left, right];

  const result = {
    equation,
    standard: equation === standard ? undefined : standard,
    roots: uniqueFactors.map(root),
    hint,
    factorization,
    zeroFactors: uniqueFactors.map((factor) => `${linear(factor)} = 0`).join(' 或 '),
  };

  if (bossOffset !== undefined) {
    const [leftA, leftB] = left;
    const [rightA, rightB] = right;
    const wrongStandard = [[a, b + 2, c], [a, b, c - 2]];
    const wrongFactors = [
      factorText([leftA, leftB + 1], right),
      factorText(left, [rightA, rightB - 1]),
    ];
    result.boss = {
      standardOptions: options(standard, wrongStandard.map((terms) => `${polynomial(terms)} = 0`), bossOffset),
      factorOptions: options(factorization, wrongFactors.map((text) => `${text} = 0`), bossOffset + 1),
    };
  }

  return result;
}

const monicHint = '找出相乘等於常數項、相加等於一次項係數的兩個整數。';
const crossHint = '用十字交乘檢查兩組係數。交叉相乘的兩項相加，要等於原式的一次項。';
const squareHint = '檢查二次項和常數項的平方根，看看能不能把左式寫成完全平方。';

const templates = [
  (n, m) => question([1, -n], [1, -n - m], monicHint),
  (n, m) => question([1, n], [1, -n - m], '常數項為負，兩個整數一正一負。它們相加要等於一次項係數。'),
  (n, m) => question([1, n + m], [1, -n - m], '常數項是負的完全平方數，可以用平方差公式。'),
  (n, m) => question([1, 0], [1, -n - m], '兩項都有公因式 x。提出後，記得考慮 x = 0。', undefined, n + m),
  (n, m) => {
    const left = [1, -n];
    const right = [1, -n - m];
    const scale = m + 1;
    const equation = `${polynomial(coefficients(left, right).map((coefficient) => scale * coefficient))} = 0`;
    return question(left, right, `方程式兩邊可以同除以 ${scale}，再分解左式。`, equation);
  },
  (n, m) => question([1, n + m], [1, n + m], squareHint),
  (n, m) => question([2, 2 * m - 1], [1, -n], crossHint),
  (n, m) => question([1, n + m], [1, -n], monicHint, `${polynomial([1, m, 0])} = ${n * (n + m)}`, n + m),
  (n, m) => question([3, n % 3 === 0 ? -n - 1 : -n], [2, 2 * m - 1], crossHint),
  (n, m) => {
    const k = n + 4;
    const equation = `(x − ${m})(x + ${m + 1}) = ${k * (k + 1) - m * (m + 1)}`;
    return question([1, -k], [1, k + 1], '先展開左邊，再把右邊的常數移到左邊。', equation);
  },
  (n, m) => {
    const factor = [2, 1 - 2 * (n + m)];
    return question(factor, factor, squareHint);
  },
  (n, m) => {
    const c = 3 * Math.floor((n - 1) / 2) + (n % 2 ? 1 : 2);
    const d = 2 * m - 1;
    const equation = `3x(2x + ${d}) = ${linear([2 * c, c * d])}`;
    return question([3, -c], [2, d], crossHint, equation, n + m);
  },
];

const variants = templates.map((build, index) => {
  const candidates = new Map();
  for (let n = 1; n <= 8; n += 1) {
    for (let m = 1; m <= 4; m += 1) {
      const candidate = build(n, m);
      if (!candidates.has(candidate.equation)) candidates.set(candidate.equation, candidate);
    }
  }
  const level = stages[Math.floor(index / 4)].level;
  const id = `${level}-0${index % 4 + 1}`;
  return [...candidates.values()].map((candidate) => ({ id, level, ...candidate }));
});

export function restoreQuestions(selection) {
  if (!Array.isArray(selection) || selection.length !== variants.length) return null;
  const questions = variants.map((choices, index) => choices.at(selection[index]));
  return selection.every((index) => Number.isInteger(index) && index >= 0)
    && questions.every(Boolean) && new Set(questions.map(({ equation }) => equation)).size === questions.length
    ? questions
    : null;
}

export function chooseQuestions(previous = [], random = Math.random) {
  const used = new Set();
  const excluded = new Set(previous);
  return variants.map((choices) => {
    const unused = choices.filter(({ equation }) => !used.has(equation));
    const fresh = unused.filter(({ equation }) => !excluded.has(equation));
    const available = fresh.length > 0 ? fresh : unused;
    const choice = available[Math.floor(random() * available.length)];
    used.add(choice.equation);
    return choices.indexOf(choice);
  });
}

export function parseRoot(input) {
  const value = input.normalize('NFKC').trim().replaceAll('−', '-');
  const fraction = value.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
  if (fraction) {
    const denominator = BigInt(fraction[2]);
    return denominator === 0n ? null : [BigInt(fraction[1]), denominator];
  }

  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return null;
  const [integer, decimal = ''] = value.split('.');
  return [BigInt(integer + decimal), 10n ** BigInt(decimal.length)];
}

function equalRoots([numerator, denominator], [n, d]) {
  return n * denominator === numerator * d;
}

export function containsRoot(given, expected) {
  return given.some((root) => expected.some((candidate) => equalRoots(root, parseRoot(candidate))));
}

export function matchesRoots(given, expected) {
  const unmatched = expected.map(parseRoot);
  for (const root of given) {
    const index = unmatched.findIndex((candidate) => equalRoots(root, candidate));
    if (index === -1) return false;
    unmatched.splice(index, 1);
  }
  return unmatched.length === 0;
}
