(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./rational.js'), require('./complex.js'), require('./modes.js'));
  } else {
    root.CasioMath = root.CasioMath || {};
    Object.assign(root.CasioMath, factory(root.CasioMath, root.CasioMath, root.CasioMath));
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (rational, complexMod, modes) {
  'use strict';

  const { Fraction, ExactValue, exactTrig, toDMS, formatDMS } = rational;
  const { Complex, angleToRad, radToAngle } = complexMod;
  const { MatrixEngine, VectorEngine } = modes;

  function factorialNum(n) {
    if (n < 0 || !Number.isInteger(n)) {
      if (n < 0 && Number.isInteger(n)) throw new Error('Math ERROR');
      // Gamma for non-integer >= 0 if reasonable
      if (n > 170) throw new Error('Math ERROR');
      return gammaLanczos(n + 1);
    }
    if (n > 170) throw new Error('Math ERROR');
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }

  function gammaLanczos(z) {
    const p = [
      676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012,
      9.9843695780195716e-6, 1.5056327351493116e-7
    ];
    if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gammaLanczos(1 - z));
    z -= 1;
    let x = 0.99999999999980993;
    for (let i = 0; i < p.length; i++) x += p[i] / (z + i + 1);
    const t = z + p.length - 0.5;
    return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
  }

  function nPr(n, r) {
    if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) throw new Error('Math ERROR');
    let res = 1;
    for (let i = 0; i < r; i++) res *= (n - i);
    return res;
  }

  function nCr(n, r) {
    if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) throw new Error('Math ERROR');
    const k = Math.min(r, n - r);
    let res = 1;
    for (let i = 1; i <= k; i++) res = (res * (n - k + i)) / i;
    return Math.round(res);
  }

  const FUNCTIONS = new Set([
    'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
    'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
    'log', 'ln', 'logab', 'sqrt', 'cbrt', 'nroot', 'abs',
    'rnd', 'ran', 'ranint', 'int', 'intg',
    'pol', 'rec', 'arg', 'conjg', 'rep', 'imp',
    'det', 'trn', 'identity', 'ref', 'rref', 'angle', 'unitv',
    'integrate', 'deriv', 'sum', 'prod'
  ]);

  const MULTI_ARG_EXPR_FNS = new Set(['integrate', 'deriv', 'sum', 'prod']);

  const CONST_VARS = new Set([
    'pi', 'π', 'e', 'i',
    'a', 'b', 'c', 'd', 'e_var', 'f', 'm', 'x', 'y',
    'ans', 'preans',
    'mata', 'matb', 'matc', 'matd', 'matans',
    'vcta', 'vctb', 'vctc', 'vctd', 'vctans'
  ]);

  // Normalize user input symbols to clean ASCII/unicode forms
  function normalizeExpr(raw) {
    return raw
      .replace(/×10\^/g, '*10^')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/•/g, ' dot ')
      .replace(/²/g, '^2')
      .replace(/³/g, '^3')
      .replace(/⁻¹/g, '^(-1)')
      .replace(/√\(/g, 'sqrt(')
      .replace(/³√\(/g, 'cbrt(')
      .replace(/sin⁻¹\(/g, 'asin(')
      .replace(/cos⁻¹\(/g, 'acos(')
      .replace(/tan⁻¹\(/g, 'atan(')
      .replace(/sinh⁻¹\(/g, 'asinh(')
      .replace(/cosh⁻¹\(/g, 'acosh(')
      .replace(/tanh⁻¹\(/g, 'atanh(')
      .replace(/Ran#/g, 'ran()')
      .replace(/RanInt#\(/g, 'ranint(')
      .replace(/Abs\(/g, 'abs(');
  }

  function tokenize(raw) {
    const s = normalizeExpr(raw);
    const tokens = [];
    let i = 0;

    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }

      // Numbers (including scientific e notation like 1.5e-3)
      if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(s[i + 1] || ''))) {
        let j = i;
        while (j < s.length && /[0-9.]/.test(s[j])) j++;
        if (s[j] === 'E' || (s[j] === 'e' && (/[0-9+-]/.test(s[j + 1] || '')))) {
          // Only treat lowercase 'e' as exponent if followed by digit or +/-digit
          const next = s[j + 1] || '';
          const next2 = s[j + 2] || '';
          if (/[0-9]/.test(next) || ((next === '+' || next === '-') && /[0-9]/.test(next2))) {
            j++;
            if (s[j] === '+' || s[j] === '-') j++;
            while (j < s.length && /[0-9]/.test(s[j])) j++;
          }
        }
        const numStr = s.slice(i, j);
        // Check for DMS ° ′ ″ after number
        if (s[j] === '°') {
          let k = j + 1;
          let min = 0, sec = 0;
          const deg = Number(numStr);
          const mMatch = s.slice(k).match(/^(\d+(?:\.\d+)?)[′']/);
          if (mMatch) {
            min = Number(mMatch[1]);
            k += mMatch[0].length;
          }
          const sMatch = s.slice(k).match(/^(\d+(?:\.\d+)?)[″"]/);
          if (sMatch) {
            sec = Number(sMatch[1]);
            k += sMatch[0].length;
          }
          const decDeg = deg + min / 60 + sec / 3600;
          tokens.push({ type: 'num', value: decDeg, raw: s.slice(i, k), isDms: true });
          i = k;
          continue;
        }
        tokens.push({ type: 'num', value: Number(numStr), raw: numStr });
        i = j;
        continue;
      }

      if (ch === 'π') {
        tokens.push({ type: 'ident', value: 'pi', raw: 'π' });
        i++;
        continue;
      }

      if (ch === '∠') {
        tokens.push({ type: 'op', value: '∠' });
        i++;
        continue;
      }

      if ('+-*/^(),=!%'.includes(ch)) {
        tokens.push({ type: ch === '(' || ch === ')' || ch === ',' ? ch : 'op', value: ch });
        i++;
        continue;
      }

      // Identifiers (functions, variables, nPr 'P', nCr 'C', 'dot', 'cross', 'root')
      if (/[A-Za-z_]/.test(ch)) {
        if ((ch === 'P' || ch === 'C') && !/[A-Za-z_]/.test(s[i + 1] || '')) {
          const prev = tokens[tokens.length - 1];
          if (prev && (prev.type === 'num' || (prev.type === 'ident' && !FUNCTIONS.has(prev.value)) || prev.type === ')' || prev.value === '!')) {
            tokens.push({ type: 'op', value: ch === 'P' ? 'npr' : 'ncr' });
            i++;
            continue;
          }
        }
        let j = i;
        while (j < s.length && /[A-Za-z0-9_#]/.test(s[j])) j++;
        const word = s.slice(i, j);
        const lower = word.toLowerCase();

        if (lower === 'dot' || lower === 'cross' || lower === 'npr' || lower === 'ncr') {
          tokens.push({ type: 'op', value: lower });
          i = j;
          continue;
        }

        // Check if multi-char word is a known function or known multi-char identifier
        if (FUNCTIONS.has(lower) || CONST_VARS.has(lower)) {
          tokens.push({ type: 'ident', value: lower, raw: word });
          i = j;
          continue;
        }

        // Handle concatenated variables/functions like "2xy" or "xsin(x)" or "3Ans"
        // Split character by character or match prefix
        let k = i;
        let matched = false;
        const multiNames = ['preans', 'matans', 'vctans', 'mata', 'matb', 'matc', 'matd', 'vcta', 'vctb', 'vctc', 'vctd', 'ans', 'pi', ...Array.from(FUNCTIONS)];
        multiNames.sort((a, b) => b.length - a.length);
        for (const name of multiNames) {
          if (s.slice(k).toLowerCase().startsWith(name)) {
            tokens.push({ type: 'ident', value: name, raw: s.slice(k, k + name.length) });
            i = k + name.length;
            matched = true;
            break;
          }
        }
        if (!matched) {
          // Single-letter variable (A..F, M, x, y, e, i)
          tokens.push({ type: 'ident', value: ch.toLowerCase(), raw: ch });
          i++;
        }
        continue;
      }

      throw new Error('Syntax ERROR');
    }

    // Insert implicit multiplication tokens '*' where appropriate
    const out = [];
    const isOperandEnd = (t) => t && (t.type === 'num' || (t.type === 'ident' && !FUNCTIONS.has(t.value)) || t.type === ')' || (t.type === 'op' && (t.value === '!' || t.value === '%')));
    const isOperandStart = (t) => t && (t.type === 'num' || t.type === 'ident' || t.type === '(');

    for (let idx = 0; idx < tokens.length; idx++) {
      const cur = tokens[idx];
      const prev = out[out.length - 1];
      if (prev && isOperandEnd(prev) && isOperandStart(cur)) {
        // Don't insert * between function name and '(' (already excluded by !FUNCTIONS.has)
        out.push({ type: 'op', value: '*', implicit: true });
      }
      out.push(cur);
    }

    return out;
  }

  // Recursive descent parser producing AST
  function parseTokens(tokens) {
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseEquation() {
      const left = parseAddSub();
      if (peek() && peek().type === 'op' && peek().value === '=') {
        consume();
        const right = parseAddSub();
        return { type: 'eq', left, right };
      }
      return left;
    }

    function parseAddSub() {
      let node = parseMulDiv();
      while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseMulDiv();
        node = { type: 'bin', op, left: node, right };
      }
      return node;
    }

    function parseMulDiv() {
      let node = parseComb();
      while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === 'dot' || peek().value === 'cross')) {
        const op = consume().value;
        const right = parseComb();
        node = { type: 'bin', op, left: node, right };
      }
      return node;
    }

    function parseComb() {
      let node = parseUnary();
      while (peek() && peek().type === 'op' && (peek().value === 'npr' || peek().value === 'ncr')) {
        const op = consume().value;
        const right = parseUnary();
        node = { type: 'bin', op, left: node, right };
      }
      return node;
    }

    function parseUnary() {
      if (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const arg = parseUnary();
        return op === '-' ? { type: 'neg', arg } : arg;
      }
      return parsePower();
    }

    function parsePower() {
      let node = parsePolar();
      if (peek() && peek().type === 'op' && peek().value === '^') {
        consume();
        const exp = parseUnary();
        return { type: 'bin', op: '^', left: node, right: exp };
      }
      return node;
    }

    function parsePolar() {
      let node = parsePostfix();
      if (peek() && peek().type === 'op' && peek().value === '∠') {
        consume();
        const angle = parseUnary();
        return { type: 'polar', r: node, theta: angle };
      }
      return node;
    }

    function parsePostfix() {
      let node = parsePrimary();
      while (peek() && peek().type === 'op' && (peek().value === '!' || peek().value === '%')) {
        const op = consume().value;
        node = { type: 'post', op, arg: node };
      }
      return node;
    }

    function parsePrimary() {
      const t = peek();
      if (!t) throw new Error('Syntax ERROR');
      if (t.type === 'num') {
        consume();
        return { type: 'num', value: t.value, raw: t.raw, isDms: !!t.isDms };
      }
      if (t.type === '(') {
        consume();
        const expr = parseAddSub();
        if (!peek() || peek().type !== ')') throw new Error('Syntax ERROR');
        consume();
        return expr;
      }
      if (t.type === 'ident') {
        consume();
        if (FUNCTIONS.has(t.value)) {
          if (!peek() || peek().type !== '(') {
            // Allow sin x without parentheses!
            const arg = parseUnary();
            return { type: 'call', name: t.value, args: [arg] };
          }
          consume(); // '('
          const args = [];
          if (peek() && peek().type !== ')') {
            args.push(parseAddSub());
            while (peek() && peek().type === ',') {
              consume();
              args.push(parseAddSub());
            }
          }
          if (!peek() || peek().type !== ')') throw new Error('Syntax ERROR');
          consume();
          return { type: 'call', name: t.value, args };
        }
        return { type: 'var', name: t.value, raw: t.raw };
      }
      throw new Error('Syntax ERROR');
    }

    const ast = parseEquation();
    if (pos < tokens.length) throw new Error('Syntax ERROR');
    return ast;
  }

  function parseExpression(exprStr) {
    const tokens = tokenize(exprStr);
    if (tokens.length === 0) throw new Error('Syntax ERROR');
    return parseTokens(tokens);
  }

  // Extract assignable variables A-F, x, y used in an expression
  function extractVariables(exprStr) {
    try {
      const tokens = tokenize(exprStr);
      const vars = new Set();
      const mapName = { a: 'A', b: 'B', c: 'C', d: 'D', f: 'F', m: 'M', x: 'x', y: 'y' };
      for (const t of tokens) {
        if (t.type === 'ident' && !FUNCTIONS.has(t.value)) {
          if (mapName[t.value]) vars.add(mapName[t.value]);
          else if (t.raw === 'E') vars.add('E');
        }
      }
      return Array.from(vars);
    } catch {
      return [];
    }
  }

  // =========================================================================
  // EXACT SYMBOLIC EVALUATOR (returns ExactValue or null)
  // =========================================================================
  function evalExact(node, ctx) {
    const angleUnit = ctx.angleUnit || 'Deg';
    const vars = ctx.vars || {};

    switch (node.type) {
      case 'num': {
        if (node.isDms) return null;
        if (node.raw && /[eE]/.test(node.raw)) return null;
        const f = Fraction.fromString(node.raw || String(node.value));
        return ExactValue.fromFraction(f);
      }
      case 'var': {
        if (node.name === 'pi') return ExactValue.fromPi();
        if (node.name === 'e' || node.name === 'i') return null;
        const vKey = resolveVarKey(node.name, node.raw);
        if (vKey === 'Ans' && ctx.ansExact) return ctx.ansExact;
        if (vKey === 'PreAns' && ctx.preAnsExact) return ctx.preAnsExact;
        const val = vars[vKey];
        if (typeof val === 'number' && Number.isFinite(val)) {
          const f = Fraction.fromNumber(val, 10000, 1e-12);
          return f ? ExactValue.fromFraction(f) : null;
        }
        return null;
      }
      case 'neg': {
        const a = evalExact(node.arg, ctx);
        return a ? a.neg() : null;
      }
      case 'post': {
        const a = evalExact(node.arg, ctx);
        if (!a) return null;
        const f = a.asFraction();
        if (!f) return null;
        if (node.op === '%') return ExactValue.fromFraction(f.mul(new Fraction(1n, 100n)));
        if (node.op === '!') {
          if (!f.isInteger() || f.n < 0n || f.n > 20n) return null;
          let r = 1n;
          for (let k = 2n; k <= f.n; k++) r *= k;
          return ExactValue.fromFraction(new Fraction(r, 1n));
        }
        return null;
      }
      case 'bin': {
        const L = evalExact(node.left, ctx);
        const R = evalExact(node.right, ctx);
        if (!L || !R) return null;
        if (node.op === '+') return L.add(R);
        if (node.op === '-') return L.sub(R);
        if (node.op === '*') return L.mul(R);
        if (node.op === '/') return L.div(R);
        if (node.op === '^') {
          const rf = R.asFraction();
          if (!rf) return null;
          if (rf.isInteger()) {
            return L.powInt(Number(rf.n));
          }
          // e.g. x^(1/2)
          if (rf.n === 1n && rf.d === 2n) return L.sqrt();
          if (rf.n === -1n && rf.d === 2n) {
            const sq = L.sqrt();
            return sq ? ExactValue.fromInt(1).div(sq) : null;
          }
          return null;
        }
        return null;
      }
      case 'call': {
        if (node.name === 'sqrt' && node.args.length === 1) {
          const a = evalExact(node.args[0], ctx);
          return a ? a.sqrt() : null;
        }
        if ((node.name === 'sin' || node.name === 'cos' || node.name === 'tan') && node.args.length === 1) {
          const a = evalExact(node.args[0], ctx);
          return exactTrig(node.name, a, angleUnit);
        }
        if (node.name === 'abs' && node.args.length === 1) {
          const a = evalExact(node.args[0], ctx);
          if (!a) return null;
          return a.toNumber() < 0 ? a.neg() : a;
        }
        return null;
      }
      default:
        return null;
    }
  }

  function resolveVarKey(lowerName, raw) {
    if (lowerName === 'ans') return 'Ans';
    if (lowerName === 'preans') return 'PreAns';
    if (lowerName === 'x' || lowerName === 'y') return lowerName;
    if (raw === 'E') return 'E';
    if (['a', 'b', 'c', 'd', 'f', 'm'].includes(lowerName)) return lowerName.toUpperCase();
    return raw || lowerName;
  }

  // =========================================================================
  // NUMERIC / MATRIX / VECTOR / COMPLEX EVALUATOR
  // =========================================================================
  function evalNumeric(node, ctx) {
    const angleUnit = ctx.angleUnit || 'Deg';
    const vars = ctx.vars || {};
    const matrices = ctx.matrices || {};
    const vectors = ctx.vectors || {};

    switch (node.type) {
      case 'num':
        return node.value;

      case 'var': {
        if (node.name === 'pi') return Math.PI;
        if (node.name === 'e' && node.raw !== 'E') return Math.E;
        if (node.name === 'i') {
          if (ctx.mode === 'CMPLX') return new Complex(0, 1);
          throw new Error('Syntax ERROR');
        }
        if (node.name.startsWith('mat')) {
          const key = node.name === 'matans' ? 'MatAns' : `Mat${node.name.slice(3).toUpperCase()}`;
          if (!matrices[key]) throw new Error('Dimension ERROR');
          return matrices[key];
        }
        if (node.name.startsWith('vct')) {
          const key = node.name === 'vctans' ? 'VctAns' : `Vct${node.name.slice(3).toUpperCase()}`;
          if (!vectors[key]) throw new Error('Dimension ERROR');
          return vectors[key];
        }
        const k = resolveVarKey(node.name, node.raw);
        const val = vars[k];
        if (val === undefined) return 0;
        return val;
      }

      case 'neg': {
        const v = evalNumeric(node.arg, ctx);
        if (v instanceof Complex) return v.neg();
        if (Array.isArray(v)) {
          return Array.isArray(v[0]) ? MatrixEngine.scale(v, -1) : VectorEngine.scale(v, -1);
        }
        return -v;
      }

      case 'polar': {
        if (ctx.mode !== 'CMPLX') throw new Error('Syntax ERROR');
        const r = evalScalar(node.r, ctx);
        const th = evalScalar(node.theta, ctx);
        return Complex.fromPolar(r, th, angleUnit);
      }

      case 'post': {
        const v = evalNumeric(node.arg, ctx);
        if (typeof v !== 'number') throw new Error('Math ERROR');
        if (node.op === '!') return factorialNum(v);
        if (node.op === '%') return v / 100;
        throw new Error('Syntax ERROR');
      }

      case 'bin': {
        const L = evalNumeric(node.left, ctx);
        const R = evalNumeric(node.right, ctx);

        // Matrix & Vector dispatch
        const lIsMat = Array.isArray(L) && Array.isArray(L[0]);
        const rIsMat = Array.isArray(R) && Array.isArray(R[0]);
        const lIsVec = Array.isArray(L) && !Array.isArray(L[0]);
        const rIsVec = Array.isArray(R) && !Array.isArray(R[0]);

        if (lIsMat || rIsMat) {
          if (lIsMat && rIsMat) {
            if (node.op === '+') return MatrixEngine.add(L, R);
            if (node.op === '-') return MatrixEngine.sub(L, R);
            if (node.op === '*') return MatrixEngine.mul(L, R);
            throw new Error('Math ERROR');
          }
          if (node.op === '*') {
            if (lIsMat && typeof R === 'number') return MatrixEngine.scale(L, R);
            if (typeof L === 'number' && rIsMat) return MatrixEngine.scale(R, L);
          }
          if (node.op === '/' && lIsMat && typeof R === 'number') {
            if (R === 0) throw new Error('Math ERROR');
            return MatrixEngine.scale(L, 1 / R);
          }
          if (node.op === '^' && lIsMat && typeof R === 'number') {
            return MatrixEngine.pow(L, R);
          }
          throw new Error('Math ERROR');
        }

        if (lIsVec || rIsVec) {
          if (lIsVec && rIsVec) {
            if (node.op === '+') return VectorEngine.add(L, R);
            if (node.op === '-') return VectorEngine.sub(L, R);
            if (node.op === 'dot') return VectorEngine.dot(L, R);
            if (node.op === 'cross' || node.op === '*') return VectorEngine.cross(L, R);
            throw new Error('Math ERROR');
          }
          if (node.op === '*') {
            if (lIsVec && typeof R === 'number') return VectorEngine.scale(L, R);
            if (typeof L === 'number' && rIsVec) return VectorEngine.scale(R, L);
          }
          if (node.op === '/' && lIsVec && typeof R === 'number') {
            if (R === 0) throw new Error('Math ERROR');
            return VectorEngine.scale(L, 1 / R);
          }
          throw new Error('Math ERROR');
        }

        // Complex dispatch
        if (L instanceof Complex || R instanceof Complex) {
          const z1 = L instanceof Complex ? L : new Complex(L, 0);
          const z2 = R instanceof Complex ? R : new Complex(R, 0);
          if (node.op === '+') return z1.add(z2);
          if (node.op === '-') return z1.sub(z2);
          if (node.op === '*') return z1.mul(z2);
          if (node.op === '/') return z1.div(z2);
          if (node.op === '^') return z1.pow(z2);
          throw new Error('Math ERROR');
        }

        // Real scalar dispatch
        if (node.op === '+') return L + R;
        if (node.op === '-') return L - R;
        if (node.op === '*') return L * R;
        if (node.op === '/') {
          if (R === 0) throw new Error('Math ERROR');
          return L / R;
        }
        if (node.op === '^') {
          if (L < 0 && !Number.isInteger(R)) {
            if (ctx.mode === 'CMPLX') return new Complex(L, 0).pow(new Complex(R, 0));
            // Check odd denominator rational like (-8)^(1/3)
            const fr = Fraction.fromNumber(R, 1000, 1e-12);
            if (fr && fr.d % 2n === 1n) {
              const root = Math.pow(Math.abs(L), 1 / Number(fr.d));
              return (Number(fr.n) % 2 === 0 ? 1 : -1) * Math.pow(root, Number(fr.n));
            }
            throw new Error('Math ERROR');
          }
          const res = Math.pow(L, R);
          if (!Number.isFinite(res)) throw new Error('Math ERROR');
          return res;
        }
        if (node.op === 'npr') return nPr(L, R);
        if (node.op === 'ncr') return nCr(L, R);
        throw new Error('Syntax ERROR');
      }

      case 'call':
        return evalCall(node, ctx);

      default:
        throw new Error('Syntax ERROR');
    }
  }

  function evalScalar(node, ctx) {
    const v = evalNumeric(node, ctx);
    if (v instanceof Complex) {
      if (!v.isReal()) throw new Error('Math ERROR');
      return v.re;
    }
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('Math ERROR');
    return v;
  }

  function evalCall(node, ctx) {
    const name = node.name;
    const angleUnit = ctx.angleUnit || 'Deg';

    // Calculus & Summation/Product with variable x
    if (MULTI_ARG_EXPR_FNS.has(name)) {
      if (name === 'integrate') {
        if (node.args.length !== 3) throw new Error('Syntax ERROR');
        const exprNode = node.args[0];
        const a = evalScalar(node.args[1], ctx);
        const b = evalScalar(node.args[2], ctx);
        return numericalIntegrate((x) => {
          const subCtx = { ...ctx, vars: { ...(ctx.vars || {}), x } };
          return evalScalar(exprNode, subCtx);
        }, a, b);
      }
      if (name === 'deriv') {
        if (node.args.length !== 2) throw new Error('Syntax ERROR');
        const exprNode = node.args[0];
        const x0 = evalScalar(node.args[1], ctx);
        return numericalDeriv((x) => {
          const subCtx = { ...ctx, vars: { ...(ctx.vars || {}), x } };
          return evalScalar(exprNode, subCtx);
        }, x0);
      }
      if (name === 'sum' || name === 'prod') {
        if (node.args.length !== 3) throw new Error('Syntax ERROR');
        const exprNode = node.args[0];
        const a = Math.trunc(evalScalar(node.args[1], ctx));
        const b = Math.trunc(evalScalar(node.args[2], ctx));
        if (Math.abs(b - a) > 100000) throw new Error('Math ERROR');
        let acc = name === 'sum' ? 0 : 1;
        const step = a <= b ? 1 : -1;
        for (let k = a; step > 0 ? k <= b : k >= b; k += step) {
          const subCtx = { ...ctx, vars: { ...(ctx.vars || {}), x: k } };
          const v = evalScalar(exprNode, subCtx);
          acc = name === 'sum' ? acc + v : acc * v;
        }
        return acc;
      }
    }

    const args = node.args.map((a) => evalNumeric(a, ctx));

    // Matrix / Vector calls
    if (name === 'det') return MatrixEngine.det(args[0]);
    if (name === 'trn') return MatrixEngine.transpose(args[0]);
    if (name === 'identity') {
      const n = args[0];
      if (!Number.isInteger(n) || n < 1 || n > 4) throw new Error('Dimension ERROR');
      return MatrixEngine.identity(n);
    }
    if (name === 'ref') return MatrixEngine.rref(args[0], false);
    if (name === 'rref') return MatrixEngine.rref(args[0], true);
    if (name === 'angle') return VectorEngine.angle(args[0], args[1], angleUnit);
    if (name === 'unitv') return VectorEngine.unit(args[0]);

    // Complex calls
    if (name === 'arg') {
      const z = args[0] instanceof Complex ? args[0] : new Complex(args[0], 0);
      return z.arg(angleUnit);
    }
    if (name === 'conjg') {
      const z = args[0] instanceof Complex ? args[0] : new Complex(args[0], 0);
      return z.conj();
    }
    if (name === 'rep') {
      const z = args[0] instanceof Complex ? args[0] : new Complex(args[0], 0);
      return z.re;
    }
    if (name === 'imp') {
      const z = args[0] instanceof Complex ? args[0] : new Complex(args[0], 0);
      return z.im;
    }

    // Abs works on Vector, Complex, Real
    if (name === 'abs') {
      const a = args[0];
      if (Array.isArray(a) && !Array.isArray(a[0])) return VectorEngine.abs(a);
      if (a instanceof Complex) return a.abs();
      return Math.abs(a);
    }

    // Complex propagation for standard functions in CMPLX mode
    if (args[0] instanceof Complex) {
      const z = args[0];
      if (name === 'sqrt') return z.sqrt();
      if (name === 'ln') return z.ln();
      if (name === 'log') return z.ln().div(new Complex(Math.LN10, 0));
      if (name === 'sin') return z.sin();
      if (name === 'cos') return z.cos();
      if (name === 'tan') return z.tan();
      throw new Error('Math ERROR');
    }

    // Real scalar functions
    const x = args[0];
    switch (name) {
      case 'sin': {
        const rad = angleToRad(x, angleUnit);
        const s = Math.sin(rad);
        return Math.abs(s) < 1e-15 ? 0 : s;
      }
      case 'cos': {
        const rad = angleToRad(x, angleUnit);
        const c = Math.cos(rad);
        return Math.abs(c) < 1e-15 ? 0 : c;
      }
      case 'tan': {
        const rad = angleToRad(x, angleUnit);
        const c = Math.cos(rad);
        if (Math.abs(c) < 1e-15) throw new Error('Math ERROR');
        const t = Math.sin(rad) / c;
        return Math.abs(t) < 1e-15 ? 0 : t;
      }
      case 'asin': {
        if (x < -1 || x > 1) throw new Error('Math ERROR');
        return radToAngle(Math.asin(x), angleUnit);
      }
      case 'acos': {
        if (x < -1 || x > 1) throw new Error('Math ERROR');
        return radToAngle(Math.acos(x), angleUnit);
      }
      case 'atan':
        return radToAngle(Math.atan(x), angleUnit);
      case 'sinh': return Math.sinh(x);
      case 'cosh': return Math.cosh(x);
      case 'tanh': return Math.tanh(x);
      case 'asinh': return Math.asinh(x);
      case 'acosh': {
        if (x < 1) throw new Error('Math ERROR');
        return Math.acosh(x);
      }
      case 'atanh': {
        if (x <= -1 || x >= 1) throw new Error('Math ERROR');
        return Math.atanh(x);
      }
      case 'log': {
        if (x <= 0) throw new Error('Math ERROR');
        return Math.log10(x);
      }
      case 'ln': {
        if (x <= 0) throw new Error('Math ERROR');
        return Math.log(x);
      }
      case 'logab': {
        const base = args[0], val = args[1];
        if (base <= 0 || base === 1 || val <= 0) throw new Error('Math ERROR');
        return Math.log(val) / Math.log(base);
      }
      case 'sqrt': {
        if (x < 0) {
          if (ctx.mode === 'CMPLX') return new Complex(x, 0).sqrt();
          throw new Error('Math ERROR');
        }
        return Math.sqrt(x);
      }
      case 'cbrt': return Math.cbrt(x);
      case 'nroot': {
        const n = args[0], val = args[1];
        if (n === 0) throw new Error('Math ERROR');
        if (val < 0 && Number.isInteger(n) && Math.abs(n) % 2 === 1) {
          return -Math.pow(-val, 1 / n);
        }
        if (val < 0) throw new Error('Math ERROR');
        return Math.pow(val, 1 / n);
      }
      case 'rnd': return Number(x.toPrecision(10));
      case 'ran': return Math.random();
      case 'ranint': {
        const lo = Math.ceil(args[0]), hi = Math.floor(args[1]);
        if (lo > hi) throw new Error('Math ERROR');
        return Math.floor(Math.random() * (hi - lo + 1)) + lo;
      }
      case 'int': return Math.trunc(x);
      case 'intg': return Math.floor(x);
      case 'pol': {
        const px = args[0], py = args[1];
        const r = Math.hypot(px, py);
        const th = radToAngle(Math.atan2(py, px), angleUnit);
        if (ctx.vars) {
          ctx.vars.x = r;
          ctx.vars.y = th;
        }
        return { type: 'POL', r, theta: th };
      }
      case 'rec': {
        const r = args[0], th = args[1];
        const rad = angleToRad(th, angleUnit);
        const rx = r * Math.cos(rad);
        const ry = r * Math.sin(rad);
        if (ctx.vars) {
          ctx.vars.x = rx;
          ctx.vars.y = ry;
        }
        return { type: 'REC', x: rx, y: ry };
      }
      default:
        throw new Error('Syntax ERROR');
    }
  }

  // =========================================================================
  // ADAPTIVE GAUSS-KRONROD (G7-K15) NUMERICAL INTEGRATION & DERIVATIVE
  // =========================================================================
  const GK_NODES = [
    0.0,
    0.2077849550078985, 0.4058451513773972, 0.5860872354676911,
    0.7415311855993944, 0.8648644233597691, 0.9491079123427585,
    0.9914553711208126
  ];
  const GK_W15 = [
    0.2094821410847278,
    0.2044329400752989, 0.1903505780647854, 0.1690047266392679,
    0.1406532597155259, 0.1047900103222502, 0.06309209262997855,
    0.02293532201052922
  ];
  const GK_W7 = [
    0.4179591836734694,
    0.0, 0.3818300505051189, 0.0,
    0.2797053914892767, 0.0, 0.1294849661688697,
    0.0
  ];

  function gk15(f, a, b) {
    const mid = 0.5 * (a + b);
    const half = 0.5 * (b - a);
    const fMid = f(mid);
    let i15 = GK_W15[0] * fMid;
    let i7 = GK_W7[0] * fMid;
    for (let k = 1; k < GK_NODES.length; k++) {
      const dx = half * GK_NODES[k];
      const fSum = f(mid - dx) + f(mid + dx);
      i15 += GK_W15[k] * fSum;
      if (GK_W7[k] !== 0) i7 += GK_W7[k] * fSum;
    }
    i15 *= half;
    i7 *= half;
    return { val: i15, err: Math.abs(i15 - i7) };
  }

  function numericalIntegrate(f, a, b, depth = 0, tol = 1e-10) {
    if (a === b) return 0;
    if (a > b) return -numericalIntegrate(f, b, a, depth, tol);
    const { val, err } = gk15(f, a, b);
    if (err <= tol * Math.max(1, Math.abs(val)) || depth >= 12) {
      return Math.abs(val) < 1e-14 ? 0 : val;
    }
    const mid = 0.5 * (a + b);
    return numericalIntegrate(f, a, mid, depth + 1, tol * 0.5) +
           numericalIntegrate(f, mid, b, depth + 1, tol * 0.5);
  }

  function numericalDeriv(f, x0) {
    const h = Math.max(1e-5, Math.abs(x0) * 1e-5);
    const d1 = (f(x0 + h) - f(x0 - h)) / (2 * h);
    const h2 = h * 0.5;
    const d2 = (f(x0 + h2) - f(x0 - h2)) / (2 * h2);
    // Richardson extrapolation
    const res = (4 * d2 - d1) / 3;
    return Math.abs(res) < 1e-12 ? 0 : res;
  }

  // =========================================================================
  // SOLVE ENGINE (Newton-Raphson + Multi-start + Bisection fallback)
  // =========================================================================
  function solveEquation(exprStr, solveVar = 'x', initialGuess = 0, ctx = {}) {
    const ast = parseExpression(exprStr);
    const f = (val) => {
      const subCtx = { ...ctx, vars: { ...(ctx.vars || {}), [solveVar]: val } };
      if (ast.type === 'eq') {
        return evalScalar(ast.left, subCtx) - evalScalar(ast.right, subCtx);
      }
      return evalScalar(ast, subCtx);
    };

    const starts = [initialGuess, 0, 1, -1, 5, -5, 10, -10, 0.5, -0.5, 100, -100];
    for (const s0 of starts) {
      let x = s0;
      let converged = false;
      for (let iter = 0; iter < 80; iter++) {
        let fx;
        try { fx = f(x); } catch { break; }
        if (!Number.isFinite(fx)) break;
        if (Math.abs(fx) < 1e-11) {
          converged = true;
          break;
        }
        let dfx;
        try { dfx = numericalDeriv(f, x); } catch { break; }
        if (!Number.isFinite(dfx) || Math.abs(dfx) < 1e-14) {
          x += 0.1;
          continue;
        }
        let step = fx / dfx;
        // Damping to keep Newton stable
        if (Math.abs(step) > 100) step = Math.sign(step) * 100;
        const nextX = x - step;
        if (Math.abs(nextX - x) < 1e-12 && Math.abs(fx) < 1e-8) {
          x = nextX;
          converged = true;
          break;
        }
        x = nextX;
      }
      if (converged) {
        const residual = f(x);
        if (Number.isFinite(residual) && Math.abs(residual) < 1e-6) {
          return {
            variable: solveVar,
            root: Math.abs(x) < 1e-12 ? 0 : x,
            residual: Math.abs(residual) < 1e-12 ? 0 : residual
          };
        }
      }
    }
    throw new Error('Can’t Solve');
  }

  // =========================================================================
  // UNIFIED EVALUATOR
  // =========================================================================
  function evaluateExpression(exprStr, ctx = {}) {
    const ast = parseExpression(exprStr);
    if (ast.type === 'eq') {
      throw new Error('Syntax ERROR');
    }
    const value = evalNumeric(ast, ctx);
    let exact = null;
    if (ctx.mode !== 'CMPLX' && typeof value === 'number') {
      try {
        exact = evalExact(ast, ctx);
      } catch {
        exact = null;
      }
    }
    return { ast, value, exact };
  }

  return {
    tokenize,
    parseExpression,
    extractVariables,
    evaluateExpression,
    solveEquation,
    numericalIntegrate,
    numericalDeriv,
    factorialNum,
    nPr,
    nCr
  };
});
