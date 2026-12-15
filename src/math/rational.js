(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CasioMath = root.CasioMath || {};
    Object.assign(root.CasioMath, factory());
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function gcdBig(a, b) {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b !== 0n) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a === 0n ? 1n : a;
  }

  function lcmBig(a, b) {
    if (a === 0n || b === 0n) return 0n;
    const ga = a < 0n ? -a : a;
    const gb = b < 0n ? -b : b;
    return (ga / gcdBig(ga, gb)) * gb;
  }

  class Fraction {
    constructor(n, d = 1n) {
      if (typeof n === 'number') n = BigInt(Math.trunc(n));
      if (typeof d === 'number') d = BigInt(Math.trunc(d));
      if (d === 0n) throw new Error('Division by zero');
      if (d < 0n) {
        n = -n;
        d = -d;
      }
      if (n === 0n) {
        this.n = 0n;
        this.d = 1n;
      } else {
        const g = gcdBig(n, d);
        this.n = n / g;
        this.d = d / g;
      }
    }

    static fromString(str) {
      const s = String(str).trim();
      if (!s) throw new Error('Invalid number');
      if (/^[+-]?\d+$/.test(s)) {
        return new Fraction(BigInt(s), 1n);
      }
      if (s.includes('/')) {
        const parts = s.split('/');
        if (parts.length !== 2) throw new Error('Invalid fraction');
        return new Fraction(BigInt(parts[0]), BigInt(parts[1]));
      }
      const m = s.match(/^([+-]?)(\d+)\.(\d+)$/);
      if (m) {
        const sign = m[1] === '-' ? -1n : 1n;
        const whole = m[2];
        const frac = m[3];
        const den = 10n ** BigInt(frac.length);
        const num = BigInt(whole) * den + BigInt(frac);
        return new Fraction(sign * num, den);
      }
      const num = Number(s);
      if (!Number.isFinite(num)) throw new Error('Invalid number');
      return Fraction.fromNumber(num);
    }

    static fromNumber(val, maxDen = 1000000, tol = 1e-11) {
      if (!Number.isFinite(val)) return null;
      if (Math.abs(val) > 1e14) return null;
      if (Number.isInteger(val)) return new Fraction(BigInt(val), 1n);
      const sign = val < 0 ? -1n : 1n;
      const x = Math.abs(val);
      // Continued fraction approximation
      let h1 = 1n, h2 = 0n;
      let k1 = 0n, k2 = 1n;
      let b = x;
      for (let i = 0; i < 40; i++) {
        const a = BigInt(Math.floor(b));
        const auxH = a * h1 + h2;
        const auxK = a * k1 + k2;
        if (auxK > BigInt(maxDen)) break;
        h2 = h1; h1 = auxH;
        k2 = k1; k1 = auxK;
        const approx = Number(h1) / Number(k1);
        if (Math.abs(x - approx) <= tol * Math.max(1, x)) {
          return new Fraction(sign * h1, k1);
        }
        const rem = b - Number(a);
        if (rem < 1e-14) break;
        b = 1 / rem;
      }
      const approx = Number(h1) / Number(k1);
      if (k1 <= BigInt(maxDen) && Math.abs(x - approx) <= tol * Math.max(1, x)) {
        return new Fraction(sign * h1, k1);
      }
      return null;
    }

    isZero() { return this.n === 0n; }
    isOne() { return this.n === 1n && this.d === 1n; }
    isNegOne() { return this.n === -1n && this.d === 1n; }
    isInteger() { return this.d === 1n; }
    sign() { return this.n < 0n ? -1 : (this.n > 0n ? 1 : 0); }

    neg() { return new Fraction(-this.n, this.d); }
    abs() { return new Fraction(this.n < 0n ? -this.n : this.n, this.d); }
    inv() {
      if (this.n === 0n) throw new Error('Division by zero');
      return new Fraction(this.d, this.n);
    }
    add(o) { return new Fraction(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new Fraction(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return new Fraction(this.n * o.n, this.d * o.d); }
    div(o) {
      if (o.n === 0n) throw new Error('Division by zero');
      return new Fraction(this.n * o.d, this.d * o.n);
    }
    pow(expInt) {
      if (expInt === 0) return new Fraction(1n, 1n);
      if (expInt < 0) return this.inv().pow(-expInt);
      const e = BigInt(expInt);
      return new Fraction(this.n ** e, this.d ** e);
    }
    equals(o) { return this.n === o.n && this.d === o.d; }
    toNumber() { return Number(this.n) / Number(this.d); }

    toImproperString() {
      if (this.d === 1n) return this.n.toString();
      return `${this.n}/${this.d}`;
    }

    toMixedString() {
      if (this.d === 1n) return this.n.toString();
      const absN = this.n < 0n ? -this.n : this.n;
      if (absN < this.d) return `${this.n}/${this.d}`;
      const whole = absN / this.d;
      const rem = absN % this.d;
      const sign = this.n < 0n ? '-' : '';
      return `${sign}${whole} ${rem}/${this.d}`;
    }
  }

  function simplifyRadical(nBig) {
    if (nBig < 0n) return null;
    if (nBig === 0n) return { outer: 0n, inner: 1n };
    if (nBig === 1n) return { outer: 1n, inner: 1n };
    // Avoid freezing on huge rads
    if (nBig > 1000000000000n) return { outer: 1n, inner: nBig };
    let outer = 1n;
    let inner = nBig;
    while (inner % 4n === 0n) {
      outer *= 2n;
      inner /= 4n;
    }
    let f = 3n;
    while (f * f <= inner) {
      const f2 = f * f;
      while (inner % f2 === 0n) {
        outer *= f;
        inner /= f2;
      }
      f += 2n;
    }
    return { outer, inner };
  }

  /**
   * ExactValue represents: sum_{r} (coeff_r * sqrt(r)) + piCoeff * pi
   * where r are positive square-free BigInts, and piCoeff is a Fraction.
   */
  class ExactValue {
    constructor(surds = new Map(), piCoeff = new Fraction(0n, 1n)) {
      this.surds = new Map();
      for (const [r, c] of surds.entries()) {
        if (!c.isZero()) {
          const prev = this.surds.get(r) || new Fraction(0n, 1n);
          const sum = prev.add(c);
          if (!sum.isZero()) this.surds.set(r, sum);
          else this.surds.delete(r);
        }
      }
      this.piCoeff = piCoeff;
    }

    static fromFraction(f) {
      const m = new Map();
      if (!f.isZero()) m.set(1n, f);
      return new ExactValue(m, new Fraction(0n, 1n));
    }

    static fromInt(n) {
      return ExactValue.fromFraction(new Fraction(BigInt(n), 1n));
    }

    static fromPi(f = new Fraction(1n, 1n)) {
      return new ExactValue(new Map(), f);
    }

    static fromSurd(radBig, coeff = new Fraction(1n, 1n)) {
      const simp = simplifyRadical(radBig);
      if (!simp) return null;
      if (simp.outer === 0n || coeff.isZero()) return ExactValue.fromInt(0);
      const m = new Map();
      m.set(simp.inner, coeff.mul(new Fraction(simp.outer, 1n)));
      return new ExactValue(m, new Fraction(0n, 1n));
    }

    isZero() { return this.surds.size === 0 && this.piCoeff.isZero(); }
    hasPi() { return !this.piCoeff.isZero(); }
    isPureRational() { return this.piCoeff.isZero() && (this.surds.size === 0 || (this.surds.size === 1 && this.surds.has(1n))); }
    isPurePi() { return this.surds.size === 0 && !this.piCoeff.isZero(); }

    asFraction() {
      if (!this.isPureRational()) return null;
      return this.surds.get(1n) || new Fraction(0n, 1n);
    }

    toNumber() {
      let total = this.piCoeff.toNumber() * Math.PI;
      for (const [r, c] of this.surds.entries()) {
        total += c.toNumber() * Math.sqrt(Number(r));
      }
      return total;
    }

    neg() {
      const m = new Map();
      for (const [r, c] of this.surds.entries()) m.set(r, c.neg());
      return new ExactValue(m, this.piCoeff.neg());
    }

    add(other) {
      // Keep exactness cleanly: allow adding surds + pi
      if (this.surds.size + other.surds.size > 6) return null;
      const m = new Map(this.surds);
      for (const [r, c] of other.surds.entries()) {
        const prev = m.get(r) || new Fraction(0n, 1n);
        const sum = prev.add(c);
        if (!sum.isZero()) m.set(r, sum);
        else m.delete(r);
      }
      if (m.size > 4) return null;
      return new ExactValue(m, this.piCoeff.add(other.piCoeff));
    }

    sub(other) {
      return this.add(other.neg());
    }

    mul(other) {
      // Cannot represent pi^2 or pi*sqrt(r) cleanly as linear ExactValue unless one is pure rational
      if ((this.hasPi() && !other.isPureRational()) || (other.hasPi() && !this.isPureRational())) {
        if (this.isZero() || other.isZero()) return ExactValue.fromInt(0);
        return null;
      }
      if (this.hasPi() && other.isPureRational()) {
        const f = other.asFraction();
        const m = new Map();
        for (const [r, c] of this.surds.entries()) m.set(r, c.mul(f));
        return new ExactValue(m, this.piCoeff.mul(f));
      }
      if (other.hasPi() && this.isPureRational()) {
        const f = this.asFraction();
        const m = new Map();
        for (const [r, c] of other.surds.entries()) m.set(r, c.mul(f));
        return new ExactValue(m, other.piCoeff.mul(f));
      }
      const m = new Map();
      for (const [r1, c1] of this.surds.entries()) {
        for (const [r2, c2] of other.surds.entries()) {
          const prodRad = r1 * r2;
          const simp = simplifyRadical(prodRad);
          if (!simp) return null;
          const coeff = c1.mul(c2).mul(new Fraction(simp.outer, 1n));
          const prev = m.get(simp.inner) || new Fraction(0n, 1n);
          const sum = prev.add(coeff);
          if (!sum.isZero()) m.set(simp.inner, sum);
          else m.delete(simp.inner);
        }
      }
      if (m.size > 4) return null;
      return new ExactValue(m, new Fraction(0n, 1n));
    }

    div(other) {
      if (other.isZero()) throw new Error('Division by zero');
      if (other.isPureRational()) {
        const f = other.asFraction();
        return this.mul(ExactValue.fromFraction(f.inv()));
      }
      // pi / pi cancellation
      if (this.isPurePi() && other.isPurePi()) {
        return ExactValue.fromFraction(this.piCoeff.div(other.piCoeff));
      }
      if (this.hasPi() || other.hasPi()) return null;
      // Single surd denominator: c*sqrt(r)
      if (other.surds.size === 1) {
        const [[r, c]] = Array.from(other.surds.entries());
        const inv = new ExactValue(new Map([[r, new Fraction(1n, 1n).div(c.mul(new Fraction(r, 1n)))]]));
        return this.mul(inv);
      }
      // Binomial surd denominator: a*sqrt(r1) + b*sqrt(r2)
      if (other.surds.size === 2) {
        const entries = Array.from(other.surds.entries());
        const [r1, c1] = entries[0];
        const [r2, c2] = entries[1];
        const conj = new ExactValue(new Map([[r1, c1], [r2, c2.neg()]]));
        // denom = c1^2 * r1 - c2^2 * r2
        const denom = c1.pow(2).mul(new Fraction(r1, 1n)).sub(c2.pow(2).mul(new Fraction(r2, 1n)));
        if (denom.isZero()) return null;
        const num = this.mul(conj);
        if (!num) return null;
        return num.mul(ExactValue.fromFraction(denom.inv()));
      }
      return null;
    }

    sqrt() {
      if (this.hasPi()) return null;
      const f = this.asFraction();
      if (!f) return null;
      if (f.sign() < 0) return null;
      if (f.isZero()) return ExactValue.fromInt(0);
      // sqrt(n/d) = sqrt(n*d)/d
      const simp = simplifyRadical(f.n * f.d);
      if (!simp) return null;
      return new ExactValue(new Map([[simp.inner, new Fraction(simp.outer, f.d)]]));
    }

    powInt(k) {
      if (!Number.isInteger(k) || Math.abs(k) > 20) return null;
      if (k === 0) return ExactValue.fromInt(1);
      if (k < 0) {
        const pos = this.powInt(-k);
        if (!pos) return null;
        return ExactValue.fromInt(1).div(pos);
      }
      let res = ExactValue.fromInt(1);
      for (let i = 0; i < k; i++) {
        res = res.mul(this);
        if (!res) return null;
      }
      return res;
    }

    /**
     * Format as clean single-line text or HTML fraction/radical notation.
     */
    formatText(fractionFormat = 'd/c') {
      if (this.isZero()) return '0';
      if (this.isPureRational()) {
        const f = this.asFraction();
        return fractionFormat === 'ab/c' ? f.toMixedString() : f.toImproperString();
      }
      // Build terms
      const parts = [];
      // Sort surds: rational (1n) first, then ascending rad
      const sortedSurds = Array.from(this.surds.entries()).sort((a, b) => (a[0] < b[0] ? -1 : 1));
      // Check if all surd denominators share a common denominator > 1 and no pi
      if (sortedSurds.length > 0 && this.piCoeff.isZero()) {
        let commonD = 1n;
        for (const [, c] of sortedSurds) commonD = lcmBig(commonD, c.d);
        if (commonD > 1n && sortedSurds.length > 1) {
          const numStr = formatSurdNumeratorText(sortedSurds.map(([r, c]) => [r, c.n * (commonD / c.d)]));
          return `(${numStr})/${commonD}`;
        }
      }
      for (const [r, c] of sortedSurds) {
        parts.push({ neg: c.sign() < 0, str: formatSingleSurdText(r, c.abs(), fractionFormat) });
      }
      if (!this.piCoeff.isZero()) {
        const c = this.piCoeff;
        const absC = c.abs();
        let str;
        if (absC.isOne()) str = 'π';
        else if (absC.d === 1n) str = `${absC.n}π`;
        else str = `${absC.n}π/${absC.d}`;
        parts.push({ neg: c.sign() < 0, str });
      }
      return parts.map((p, i) => (i === 0 ? (p.neg ? `-${p.str}` : p.str) : (p.neg ? ` - ${p.str}` : ` + ${p.str}`))).join('');
    }

    formatHtml(fractionFormat = 'd/c') {
      if (this.isZero()) return '<span>0</span>';
      if (this.isPureRational()) {
        const f = this.asFraction();
        return formatFractionHtml(f, fractionFormat);
      }
      const sortedSurds = Array.from(this.surds.entries()).sort((a, b) => (a[0] < b[0] ? -1 : 1));
      if (sortedSurds.length > 0 && this.piCoeff.isZero()) {
        let commonD = 1n;
        for (const [, c] of sortedSurds) commonD = lcmBig(commonD, c.d);
        if (commonD > 1n && sortedSurds.length > 1) {
          const numHtml = formatSurdNumeratorHtml(sortedSurds.map(([r, c]) => [r, c.n * (commonD / c.d)]));
          return `<span class="nd-frac"><span class="nd-num">${numHtml}</span><span class="nd-den">${commonD}</span></span>`;
        }
      }
      const parts = [];
      for (const [r, c] of sortedSurds) {
        parts.push({ neg: c.sign() < 0, html: formatSingleSurdHtml(r, c.abs(), fractionFormat) });
      }
      if (!this.piCoeff.isZero()) {
        const c = this.piCoeff;
        const absC = c.abs();
        let html;
        if (absC.isOne()) html = 'π';
        else if (absC.d === 1n) html = `${absC.n}π`;
        else html = `<span class="nd-frac"><span class="nd-num">${absC.n === 1n ? '' : absC.n}π</span><span class="nd-den">${absC.d}</span></span>`;
        parts.push({ neg: c.sign() < 0, html });
      }
      return parts.map((p, i) => (i === 0 ? (p.neg ? `-${p.html}` : p.html) : (p.neg ? ` − ${p.html}` : ` + ${p.html}`))).join('');
    }
  }

  function formatSingleSurdText(rad, absC, fractionFormat) {
    if (rad === 1n) {
      return fractionFormat === 'ab/c' ? absC.toMixedString() : absC.toImproperString();
    }
    const radStr = `√(${rad})`;
    if (absC.isOne()) return radStr;
    if (absC.d === 1n) return `${absC.n}${radStr}`;
    const numPrefix = absC.n === 1n ? '' : `${absC.n}`;
    return `${numPrefix}${radStr}/${absC.d}`;
  }

  function formatSurdNumeratorText(terms) {
    return terms.map(([r, coef], i) => {
      const neg = coef < 0n;
      const absCoef = neg ? -coef : coef;
      const core = r === 1n ? `${absCoef}` : `${absCoef === 1n ? '' : absCoef}√(${r})`;
      if (i === 0) return neg ? `-${core}` : core;
      return neg ? ` - ${core}` : ` + ${core}`;
    }).join('');
  }

  function formatFractionHtml(f, fractionFormat = 'd/c') {
    if (f.d === 1n) return `<span>${f.n}</span>`;
    const sign = f.n < 0n ? '−' : '';
    const absN = f.n < 0n ? -f.n : f.n;
    if (fractionFormat === 'ab/c' && absN > f.d) {
      const whole = absN / f.d;
      const rem = absN % f.d;
      return `<span class="nd-mixed">${sign}<span class="nd-whole">${whole}</span><span class="nd-frac"><span class="nd-num">${rem}</span><span class="nd-den">${f.d}</span></span></span>`;
    }
    return `<span class="nd-signed">${sign}<span class="nd-frac"><span class="nd-num">${absN}</span><span class="nd-den">${f.d}</span></span></span>`;
  }

  function formatSingleSurdHtml(rad, absC, fractionFormat) {
    if (rad === 1n) return formatFractionHtml(absC, fractionFormat);
    const radHtml = `<span class="nd-sqrt"><span class="nd-sqrt-sign">√</span><span class="nd-sqrt-body">${rad}</span></span>`;
    if (absC.isOne()) return radHtml;
    if (absC.d === 1n) return `<span>${absC.n}${radHtml}</span>`;
    const numPrefix = absC.n === 1n ? '' : absC.n;
    return `<span class="nd-frac"><span class="nd-num">${numPrefix}${radHtml}</span><span class="nd-den">${absC.d}</span></span>`;
  }

  function formatSurdNumeratorHtml(terms) {
    return terms.map(([r, coef], i) => {
      const neg = coef < 0n;
      const absCoef = neg ? -coef : coef;
      const core = r === 1n
        ? `${absCoef}`
        : `${absCoef === 1n ? '' : absCoef}<span class="nd-sqrt"><span class="nd-sqrt-sign">√</span><span class="nd-sqrt-body">${r}</span></span>`;
      if (i === 0) return neg ? `−${core}` : core;
      return neg ? ` − ${core}` : ` + ${core}`;
    }).join('');
  }

  // Exact trig table for multiples of 15 degrees (0..360 in steps of 15)
  const EXACT_SIN_Q1 = {
    0: () => ExactValue.fromInt(0),
    15: () => new ExactValue(new Map([[6n, new Fraction(1n, 4n)], [2n, new Fraction(-1n, 4n)]])),
    30: () => ExactValue.fromFraction(new Fraction(1n, 2n)),
    45: () => ExactValue.fromSurd(2n, new Fraction(1n, 2n)),
    60: () => ExactValue.fromSurd(3n, new Fraction(1n, 2n)),
    75: () => new ExactValue(new Map([[6n, new Fraction(1n, 4n)], [2n, new Fraction(1n, 4n)]])),
    90: () => ExactValue.fromInt(1)
  };

  function exactSinDeg(degNum) {
    let d = ((degNum % 360) + 360) % 360;
    if (d % 15 !== 0) return null;
    if (d <= 90) return EXACT_SIN_Q1[d]();
    if (d <= 180) return EXACT_SIN_Q1[180 - d]();
    if (d <= 270) return EXACT_SIN_Q1[d - 180]().neg();
    return EXACT_SIN_Q1[360 - d]().neg();
  }

  function exactCosDeg(degNum) {
    return exactSinDeg(90 - degNum);
  }

  function exactTanDeg(degNum) {
    const s = exactSinDeg(degNum);
    const c = exactCosDeg(degNum);
    if (!s || !c || c.isZero()) return null;
    return s.div(c);
  }

  function exactTrig(fnName, exactArg, angleUnit) {
    if (!exactArg) return null;
    let degFrac = null;
    if (angleUnit === 'Deg') {
      degFrac = exactArg.asFraction();
    } else if (angleUnit === 'Gra') {
      const f = exactArg.asFraction();
      if (f) degFrac = f.mul(new Fraction(9n, 10n));
    } else if (angleUnit === 'Rad') {
      if (exactArg.isZero()) degFrac = new Fraction(0n, 1n);
      else if (exactArg.isPurePi()) degFrac = exactArg.piCoeff.mul(new Fraction(180n, 1n));
    }
    if (!degFrac || !degFrac.isInteger()) return null;
    const degInt = Number(degFrac.n);
    if (!Number.isSafeInteger(degInt)) return null;
    if (fnName === 'sin') return exactSinDeg(degInt);
    if (fnName === 'cos') return exactCosDeg(degInt);
    if (fnName === 'tan') {
      const d = ((degInt % 180) + 180) % 180;
      if (d === 90) throw new Error('Math ERROR');
      return exactTanDeg(degInt);
    }
    return null;
  }

  /**
   * Prime Factorization (FACT) for integers
   */
  function primeFactorize(num) {
    if (!Number.isInteger(num) || Math.abs(num) > 1e13) {
      throw new Error('Math ERROR');
    }
    if (num === 0 || num === 1 || num === -1) {
      return { sign: num < 0 ? -1 : 1, factors: [], raw: num };
    }
    const sign = num < 0 ? -1 : 1;
    let n = Math.abs(num);
    const factors = [];
    let count = 0;
    while (n % 2 === 0) {
      count++;
      n /= 2;
    }
    if (count > 0) factors.push([2, count]);
    let p = 3;
    while (p * p <= n) {
      count = 0;
      while (n % p === 0) {
        count++;
        n /= p;
      }
      if (count > 0) factors.push([p, count]);
      p += 2;
    }
    if (n > 1) factors.push([n, 1]);
    return { sign, factors, raw: num };
  }

  function formatPrimeFactors(pf) {
    if (pf.factors.length === 0) return String(pf.raw);
    const supMap = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
    const toSup = (k) => String(k).split('').map((c) => supMap[c] || c).join('');
    const body = pf.factors.map(([p, e]) => (e === 1 ? `${p}` : `${p}${toSup(e)}`)).join('×');
    return pf.sign < 0 ? `-${body}` : body;
  }

  /**
   * DMS conversion
   */
  function toDMS(decimalDegrees) {
    const sign = decimalDegrees < 0 ? -1 : 1;
    let abs = Math.abs(decimalDegrees);
    let d = Math.floor(abs + 1e-12);
    let rem = (abs - d) * 60;
    let m = Math.floor(rem + 1e-10);
    let s = (rem - m) * 60;
    s = Math.round(s * 100) / 100;
    if (s >= 60) {
      s = 0;
      m += 1;
    }
    if (m >= 60) {
      m = 0;
      d += 1;
    }
    return { sign, d, m, s };
  }

  function formatDMS(decimalDegrees) {
    const { sign, d, m, s } = toDMS(decimalDegrees);
    return `${sign < 0 ? '-' : ''}${d}°${m}′${Number(s.toFixed(2))}″`;
  }

  /**
   * Number formatting matching Casio fx-991EX (Fix, Sci, Norm1, Norm2, ENG, DigitSep, DecimalMark)
   */
  function addDigitSeparators(intStr, sep = ',') {
    const sign = intStr.startsWith('-') ? '-' : '';
    const digits = sign ? intStr.slice(1) : intStr;
    return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  }

  function formatDecimal(value, settings = {}, engShift = null) {
    if (!Number.isFinite(value)) return 'Math ERROR';
    if (Object.is(value, -0) || Math.abs(value) < 1e-15) value = 0;

    const {
      numberFormat = 'Norm1', // Norm1 | Norm2 | Fix | Sci
      numberDigits = 3,       // 0..9 for Fix/Sci
      digitSeparator = false,
      decimalMark = 'Dot'     // Dot | Comma
    } = settings;

    const decChar = decimalMark === 'Comma' ? ',' : '.';
    const sepChar = decimalMark === 'Comma' ? '.' : ',';

    const applyMarks = (str) => {
      let [mantissa, exp] = str.split('e');
      let [intPart, fracPart] = mantissa.split('.');
      if (digitSeparator) {
        intPart = addDigitSeparators(intPart, sepChar);
      }
      let out = fracPart !== undefined ? `${intPart}${decChar}${fracPart}` : intPart;
      if (exp !== undefined) {
        const expNum = Number(exp);
        out += `×10^(${expNum})`;
      }
      return out;
    };

    // Engineering notation mode (ENG / SHIFT+ENG)
    if (engShift !== null && value !== 0) {
      const sign = value < 0 ? '-' : '';
      const abs = Math.abs(value);
      const baseExp = Math.floor(Math.log10(abs) / 3) * 3;
      const targetExp = baseExp + engShift * 3;
      const mant = abs / Math.pow(10, targetExp);
      const rounded = Number(mant.toPrecision(10));
      let mantStr = rounded.toString();
      if (mantStr.includes('e')) mantStr = rounded.toFixed(10).replace(/\.?0+$/, '');
      return applyMarks(`${sign}${mantStr}e${targetExp}`);
    }

    if (numberFormat === 'Fix') {
      const d = Math.max(0, Math.min(9, numberDigits));
      if (Math.abs(value) >= 1e10 || (value !== 0 && Math.abs(value) < Math.pow(10, -d - 1))) {
        const s = value.toExponential(Math.max(0, d));
        return applyMarks(s.replace(/e\+?/, 'e'));
      }
      return applyMarks(value.toFixed(d));
    }

    if (numberFormat === 'Sci') {
      const d = Math.max(1, Math.min(10, numberDigits === 0 ? 10 : numberDigits));
      const s = value.toExponential(d - 1);
      return applyMarks(s.replace(/e\+?/, 'e'));
    }

    // Norm1 (exp < -2 or >= 10 -> sci) | Norm2 (exp < -9 or >= 10 -> sci)
    if (value === 0) return '0';
    const abs = Math.abs(value);
    const exp = Math.floor(Math.log10(abs));
    const lowerBound = numberFormat === 'Norm2' ? -9 : -2;
    if (exp >= 10 || exp < lowerBound) {
      const rounded = Number(value.toPrecision(10));
      const s = rounded.toExponential().replace(/e\+?/, 'e');
      return applyMarks(s);
    }
    const rounded = Number(value.toPrecision(10));
    let str = rounded.toString();
    if (str.includes('e')) {
      str = rounded.toFixed(10).replace(/\.?0+$/, '');
    }
    return applyMarks(str);
  }

  return {
    gcdBig,
    lcmBig,
    Fraction,
    ExactValue,
    simplifyRadical,
    exactTrig,
    primeFactorize,
    formatPrimeFactors,
    toDMS,
    formatDMS,
    formatDecimal
  };
});
