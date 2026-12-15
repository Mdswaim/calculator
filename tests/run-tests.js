const assert = require('assert');
const rational = require('../src/math/rational.js');
const { Complex } = require('../src/math/complex.js');
const modes = require('../src/math/modes.js');
const parser = require('../src/math/parser.js');

const { Fraction, ExactValue, primeFactorize, formatPrimeFactors, formatDMS, formatDecimal } = rational;
const {
  CONSTANTS, CONVERSIONS, BaseNEngine, MatrixEngine, VectorEngine,
  StatsEngine, DistEngine, EquationEngine, RatioEngine, SpreadsheetEngine
} = modes;

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    failed++;
    console.error(`FAIL: ${name}\n  ${err.stack || err.message}`);
  }
}

function approx(a, b, tol = 1e-6, msg = '') {
  assert(Math.abs(a - b) <= tol, `${msg} expected ~${b}, got ${a}`);
}

// 1. Rational & Exact Surd Tests
test('Fraction arithmetic & mixed formatting', () => {
  const f1 = new Fraction(1, 3);
  const f2 = new Fraction(1, 6);
  assert.strictEqual(f1.add(f2).toImproperString(), '1/2');
  const f3 = new Fraction(7, 4);
  assert.strictEqual(f3.toMixedString(), '1 3/4');
});

test('Exact surds & trig', () => {
  const r1 = parser.evaluateExpression('sqrt(8) + sqrt(18)', { angleUnit: 'Deg' });
  assert.strictEqual(r1.exact.formatText(), '5√(2)');
  const r2 = parser.evaluateExpression('sin(60) + cos(30)', { angleUnit: 'Deg' });
  assert.strictEqual(r2.exact.formatText(), '√(3)');
  const r3 = parser.evaluateExpression('1/(sqrt(3)-sqrt(2))', { angleUnit: 'Deg' });
  assert.strictEqual(r3.exact.formatText(), '√(2) + √(3)');
  const r4 = parser.evaluateExpression('pi/2 + pi/3', { angleUnit: 'Rad' });
  assert.strictEqual(r4.exact.formatText(), '5π/6');
});

test('Prime factorization & DMS', () => {
  assert.strictEqual(formatPrimeFactors(primeFactorize(360)), '2³×3²×5');
  assert.strictEqual(formatDMS(12.5025), '12°30′9″');
});

test('Formatting Fix/Sci/Norm/ENG', () => {
  assert.strictEqual(formatDecimal(12.3456, { numberFormat: 'Fix', numberDigits: 2 }), '12.35');
  assert.strictEqual(formatDecimal(12345, {}, 0), '12.345×10^(3)');
  assert.strictEqual(formatDecimal(1234567, { digitSeparator: true }), '1,234,567');
});

// 2. Complex Mode Tests
test('Complex arithmetic & polar', () => {
  const r = parser.evaluateExpression('(3+4i)*(1-2i)', { mode: 'CMPLX', angleUnit: 'Deg' });
  approx(r.value.re, 11);
  approx(r.value.im, -2);
  const p = parser.evaluateExpression('2∠60', { mode: 'CMPLX', angleUnit: 'Deg' });
  approx(p.value.re, 1);
  approx(p.value.im, Math.sqrt(3));
});

// 3. Calculus, Aggregation, CALC & SOLVE
test('Definite integral, derivative, sum, prod', () => {
  const ig = parser.evaluateExpression('integrate(x^2, 0, 3)', { angleUnit: 'Rad' });
  approx(ig.value, 9, 1e-8);
  const dv = parser.evaluateExpression('deriv(sin(x), 0)', { angleUnit: 'Rad' });
  approx(dv.value, 1, 1e-7);
  const sm = parser.evaluateExpression('sum(x, 1, 10)', {});
  assert.strictEqual(sm.value, 55);
  const pr = parser.evaluateExpression('prod(x, 1, 5)', {});
  assert.strictEqual(pr.value, 120);
});

test('SOLVE Newton-Raphson', () => {
  const res = parser.solveEquation('x^2 - 5x + 6 = 0', 'x', 2.2, { angleUnit: 'Deg' });
  approx(res.root, 2, 1e-7);
  const res2 = parser.solveEquation('cos(x) = x', 'x', 0.5, { angleUnit: 'Rad' });
  approx(res2.root, 0.7390851332, 1e-7);
});

test('nPr, nCr, Pol, Rec', () => {
  assert.strictEqual(parser.evaluateExpression('5P2', {}).value, 20);
  assert.strictEqual(parser.evaluateExpression('5C2', {}).value, 10);
  const vars = {};
  const pol = parser.evaluateExpression('Pol(3, 4)', { angleUnit: 'Deg', vars });
  approx(pol.value.r, 5);
  approx(vars.x, 5);
});

// 4. Base-N Tests
test('Base-N 32-bit signed & bitwise', () => {
  assert.strictEqual(BaseNEngine.evaluate('FF and 0F', 'HEX'), 15);
  assert.strictEqual(BaseNEngine.format(-1, 'HEX'), 'FFFFFFFF');
  assert.strictEqual(BaseNEngine.evaluate('1010 xor 1100', 'BIN'), 6);
  assert.strictEqual(BaseNEngine.evaluate('77 + 1', 'OCT'), 64);
  assert.strictEqual(BaseNEngine.evaluate('10×3−4÷2', 'DEC'), 28);
});

// 5. Matrix & Vector Tests
test('Matrix det, inverse, mul, rref', () => {
  const A = [[1, 2], [3, 4]];
  approx(MatrixEngine.det(A), -2);
  const inv = MatrixEngine.inverse(A);
  const id = MatrixEngine.mul(A, inv);
  approx(id[0][0], 1); approx(id[0][1], 0);
  approx(id[1][0], 0); approx(id[1][1], 1);
  const rref = MatrixEngine.rref([[1, 2, 5], [3, 4, 11]]);
  approx(rref[0][2], 1); approx(rref[1][2], 2);
});

test('Vector dot, cross, angle, unit', () => {
  const u = [1, 0, 0], v = [0, 1, 0];
  assert.strictEqual(VectorEngine.dot(u, v), 0);
  assert.deepStrictEqual(VectorEngine.cross(u, v), [0, 0, 1]);
  approx(VectorEngine.angle(u, v, 'Deg'), 90);
});

// 6. Statistics & Regressions
test('Stats 1-Var & Linear/Quad regressions', () => {
  const s1 = StatsEngine.compute1Var([{ x: 2 }, { x: 4 }, { x: 6 }, { x: 8 }]);
  approx(s1.mean, 5);
  approx(s1.med, 5);
  const lin = StatsEngine.compute2VarAndReg([{ x: 1, y: 3 }, { x: 2, y: 5 }, { x: 3, y: 7 }], 'LINEAR');
  approx(lin.reg.a, 1);
  approx(lin.reg.b, 2);
  approx(lin.reg.r, 1);
  const quad = StatsEngine.compute2VarAndReg([{ x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 7 }], 'QUAD');
  approx(quad.reg.a, 1);
  approx(quad.reg.b, 1);
  approx(quad.reg.c, 1);
});

// 7. Distributions
test('Distributions Normal, Binomial, Poisson', () => {
  approx(DistEngine.normalCD(-1, 1, 1, 0), 0.68268949, 1e-6);
  approx(DistEngine.invNormal(0.975, 1, 0), 1.95996398, 1e-5);
  approx(DistEngine.binomialPD(2, 5, 0.5), 0.3125, 1e-6);
  approx(DistEngine.poissonPD(3, 2), Math.exp(-2) * 8 / 6, 1e-6);
});

// 8. Equation, Inequality, Ratio
test('Equations linear & polynomial + Inequality + Ratio', () => {
  const sim = EquationEngine.solveSimultaneous([[2, 1], [1, -1]], [5, 1]);
  approx(sim.roots[0], 2); approx(sim.roots[1], 1);
  const cubic = EquationEngine.solvePolynomial([1, -6, 11, -6]); // roots 3, 2, 1
  const realRoots = cubic.roots.map((z) => z.re).sort((a, b) => a - b);
  approx(realRoots[0], 1, 1e-6); approx(realRoots[1], 2, 1e-6); approx(realRoots[2], 3, 1e-6);
  const ineq = EquationEngine.solveInequality([1, 0, -4], '>='); // x <= -2 or x >= 2
  assert.strictEqual(ineq.intervals.length, 2);
  approx(ineq.intervals[0].right, -2);
  approx(ineq.intervals[1].left, 2);
  approx(RatioEngine.solve('LEFT', 2, 5, 15), 6);
  approx(RatioEngine.solve('RIGHT', 2, 5, 6), 15);
});

// 9. Spreadsheet & Constants/Conversions counts
test('Spreadsheet formulas & 47 constants / 40 conversions', () => {
  assert.strictEqual(CONSTANTS.length, 47);
  assert.strictEqual(CONVERSIONS.length, 40);
  const res = SpreadsheetEngine.evaluateAll(
    { A1: '10', A2: '20', A3: '=SUM(A1:A2)', B1: '=A3*2' },
    (expr) => parser.evaluateExpression(expr, {}).value
  );
  assert.strictEqual(res.A3.value, 30);
  assert.strictEqual(res.B1.value, 60);
  approx(CONVERSIONS[38].fn(212), 100); // 212 F -> 100 C
});

// 10. Regressions (Exp/Power/Log/Inverse), Quartic Polynomial, & Natural Display
test('Additional regressions, quartic roots & natural display', () => {
  const expFit = StatsEngine.compute2VarAndReg([{ x: 1, y: 2 }, { x: 2, y: 4 }, { x: 3, y: 8 }], 'EXP_AB');
  approx(expFit.reg.a, 1, 1e-6);
  approx(expFit.reg.b, 2, 1e-6);

  const powFit = StatsEngine.compute2VarAndReg([{ x: 1, y: 3 }, { x: 2, y: 12 }, { x: 3, y: 27 }], 'POWER');
  approx(powFit.reg.a, 3, 1e-6);
  approx(powFit.reg.b, 2, 1e-6);

  // (x-1)(x-2)(x-3)(x-4) = x^4 - 10x^3 + 35x^2 - 50x + 24
  const quartic = EquationEngine.solvePolynomial([1, -10, 35, -50, 24]);
  const qRoots = quartic.roots.map((z) => z.re).sort((a, b) => a - b);
  approx(qRoots[0], 1, 1e-5); approx(qRoots[1], 2, 1e-5); approx(qRoots[2], 3, 1e-5); approx(qRoots[3], 4, 1e-5);

  const nd = require('../src/ui/natural-display.js');
  const html = nd.renderExpressionWithCursor('sqrt(2)+(1)/(3)', 5);
  assert(html.includes('nd-sqrt') && html.includes('nd-frac') && html.includes('lcd-cursor'));
});

console.log(`Test Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
