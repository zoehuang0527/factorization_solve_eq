export const stages = [
  { level: 'basic', name: '第一關', title: '找出因式', skill: '辨認公因式與平方差', cleared: '你已能用因式分解找出方程式的解。' },
  { level: 'intermediate', name: '第二關', title: '讓右邊歸零', skill: '練習移項與化簡', cleared: '你已能先移項，再用零乘積性質求解。' },
  { level: 'challenge', name: '第三關', title: '破解方程式', skill: '挑戰分數解與重根', cleared: '你已能用因式分解處理分數解和重根。' },
];

export const questions = [
  {
    id: 'basic-01', level: 'basic',
    equation: 'x² − 5x + 6 = 0', roots: ['2', '3'],
    hint: '找出相乘等於 6、相加等於 −5 的兩個整數。',
    factorization: '(x − 2)(x − 3) = 0',
    zeroFactors: 'x − 2 = 0 或 x − 3 = 0',
  },
  {
    id: 'basic-02', level: 'basic',
    equation: 'x² + x − 12 = 0', roots: ['−4', '3'],
    hint: '兩數相乘等於 −12，代表一正一負。哪一組相加等於 1？',
    factorization: '(x + 4)(x − 3) = 0',
    zeroFactors: 'x + 4 = 0 或 x − 3 = 0',
  },
  {
    id: 'basic-03', level: 'basic',
    equation: 'x² − 16 = 0', roots: ['−4', '4'],
    hint: '把 16 寫成 4²，再利用平方差公式。',
    factorization: '(x + 4)(x − 4) = 0',
    zeroFactors: 'x + 4 = 0 或 x − 4 = 0',
  },
  {
    id: 'basic-04', level: 'basic',
    equation: 'x² − 7x = 0', roots: ['0', '7'],
    hint: '左邊兩項都有公因式 x。提出 x 後，記得也要考慮 x 等於 0。',
    factorization: 'x(x − 7) = 0',
    zeroFactors: 'x = 0 或 x − 7 = 0',
    boss: {
      standardOptions: ['x − 7 = 0', 'x² − 7x = 0', 'x² + 7x = 0'],
      factorOptions: ['x(x − 7) = 0', '(x − 7)² = 0', 'x(x + 7) = 0'],
    },
  },
  {
    id: 'intermediate-01', level: 'intermediate',
    equation: 'x² + 3x = 18', roots: ['−6', '3'],
    hint: '先把 18 移到左邊，找出相乘等於 −18、相加等於 3 的兩個整數。',
    standard: 'x² + 3x − 18 = 0',
    factorization: '(x + 6)(x − 3) = 0',
    zeroFactors: 'x + 6 = 0 或 x − 3 = 0',
    boss: {
      standardOptions: ['x² − 3x − 18 = 0', 'x² + 3x + 18 = 0', 'x² + 3x − 18 = 0'],
      factorOptions: ['(x − 6)(x + 3) = 0', '(x + 6)(x − 3) = 0', '(x − 6)(x − 3) = 0'],
    },
  },
  {
    id: 'intermediate-02', level: 'intermediate',
    equation: '2x² − 10x + 12 = 0', roots: ['2', '3'],
    hint: '方程式的每一項都可以除以 2，先把係數化簡。',
    standard: 'x² − 5x + 6 = 0',
    factorization: '(x − 2)(x − 3) = 0',
    zeroFactors: 'x − 2 = 0 或 x − 3 = 0',
  },
  {
    id: 'intermediate-03', level: 'intermediate',
    equation: 'x² + 8x + 16 = 0', roots: ['−4'],
    hint: '16 = 4²，8 = 2 × 4。想想能不能把左邊寫成一個一次式的平方。',
    factorization: '(x + 4)² = 0',
    zeroFactors: 'x + 4 = 0',
  },
  {
    id: 'intermediate-04', level: 'intermediate',
    equation: '2x² + 7x + 3 = 0', roots: ['−1/2', '−3'],
    hint: '先試 (2x + 1)(x + 3)，用十字交乘檢查一次項的係數。',
    factorization: '(2x + 1)(x + 3) = 0',
    zeroFactors: '2x + 1 = 0 或 x + 3 = 0',
  },
  {
    id: 'challenge-01', level: 'challenge',
    equation: '6x² + x − 2 = 0', roots: ['−2/3', '1/2'],
    hint: '把 6x² 拆成 3x 與 2x 的乘積。常數項可試 2 與 −1，檢查交叉相乘後是否相加為 x。',
    factorization: '(3x + 2)(2x − 1) = 0',
    zeroFactors: '3x + 2 = 0 或 2x − 1 = 0',
  },
  {
    id: 'challenge-02', level: 'challenge',
    equation: '(x − 2)(x + 1) = 4', roots: ['−2', '3'],
    hint: '先展開左式，再把 4 移到左邊。右邊等於 0 之後才能使用零乘積性質。',
    standard: 'x² − x − 6 = 0',
    factorization: '(x − 3)(x + 2) = 0',
    zeroFactors: 'x − 3 = 0 或 x + 2 = 0',
  },
  {
    id: 'challenge-03', level: 'challenge',
    equation: '4x² − 12x + 9 = 0', roots: ['3/2'],
    hint: '首項和常數項分別是 (2x)² 和 3²。檢查看看中間項是否等於 −2 × 2x × 3。',
    factorization: '(2x − 3)² = 0',
    zeroFactors: '2x − 3 = 0',
  },
  {
    id: 'challenge-04', level: 'challenge',
    equation: '3x(2x − 1) = x + 2', roots: ['−1/3', '1'],
    hint: '展開左邊後，把右邊的 x 和 2 都移到左邊。再試著把首項拆成 3x 與 2x 的乘積。',
    standard: '6x² − 4x − 2 = 0',
    factorization: '(3x + 1)(2x − 2) = 0',
    zeroFactors: '3x + 1 = 0 或 2x − 2 = 0',
    boss: {
      standardOptions: ['6x² − 4x − 2 = 0', '6x² − 2x − 2 = 0', '6x² − 4x + 2 = 0'],
      factorOptions: ['(3x − 1)(2x + 2) = 0', '(3x + 1)(2x + 2) = 0', '(3x + 1)(2x − 2) = 0'],
    },
  },
];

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
