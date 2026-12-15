(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./rational.js'));
  } else {
    root.CasioMath = root.CasioMath || {};
    Object.assign(root.CasioMath, factory(root.CasioMath));
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (rational) {
  'use strict';

  function angleToRad(angle, unit = 'Deg') {
    if (unit === 'Deg') return (angle * Math.PI) / 180;
    if (unit === 'Gra') return (angle * Math.PI) / 200;
    return angle;
  }

  function radToAngle(rad, unit = 'Deg') {
    if (unit === 'Deg') return (rad * 180) / Math.PI;
    if (unit === 'Gra') return (rad * 200) / Math.PI;
    return rad;
  }

  class Complex {
    constructor(re = 0, im = 0) {
      this.re = Math.abs(re) < 1e-14 ? 0 : re;
      this.im = Math.abs(im) < 1e-14 ? 0 : im;
    }

    static fromPolar(r, theta, angleUnit = 'Deg') {
      const rad = angleToRad(theta, angleUnit);
      return new Complex(r * Math.cos(rad), r * Math.sin(rad));
    }

    isReal() {
      return Math.abs(this.im) < 1e-13;
    }

    isZero() {
      return Math.abs(this.re) < 1e-14 && Math.abs(this.im) < 1e-14;
    }

    neg() { return new Complex(-this.re, -this.im); }
    conj() { return new Complex(this.re, -this.im); }
    abs() { return Math.hypot(this.re, this.im); }

    arg(angleUnit = 'Deg') {
      if (this.isZero()) return 0;
      const rad = Math.atan2(this.im, this.re);
      return radToAngle(rad, angleUnit);
    }

    add(o) { return new Complex(this.re + o.re, this.im + o.im); }
    sub(o) { return new Complex(this.re - o.re, this.im - o.im); }

    mul(o) {
      return new Complex(
        this.re * o.re - this.im * o.im,
        this.re * o.im + this.im * o.re
      );
    }

    div(o) {
      const denom = o.re * o.re + o.im * o.im;
      if (denom === 0) throw new Error('Math ERROR');
      return new Complex(
        (this.re * o.re + this.im * o.im) / denom,
        (this.im * o.re - this.re * o.im) / denom
      );
    }

    exp() {
      const er = Math.exp(this.re);
      return new Complex(er * Math.cos(this.im), er * Math.sin(this.im));
    }

    ln() {
      if (this.isZero()) throw new Error('Math ERROR');
      return new Complex(Math.log(this.abs()), Math.atan2(this.im, this.re));
    }

    sqrt() {
      const r = this.abs();
      if (r === 0) return new Complex(0, 0);
      const u = Math.sqrt((r + this.re) / 2);
      const v = (this.im >= 0 ? 1 : -1) * Math.sqrt(Math.max(0, (r - this.re) / 2));
      return new Complex(u, v);
    }

    pow(o) {
      if (o.isReal() && Number.isInteger(o.re) && Math.abs(o.re) <= 32) {
        const k = o.re;
        if (k === 0) return new Complex(1, 0);
        if (k < 0) return new Complex(1, 0).div(this.pow(new Complex(-k, 0)));
        let res = new Complex(1, 0);
        let base = this;
        let n = k;
        while (n > 0) {
          if (n & 1) res = res.mul(base);
          base = base.mul(base);
          n >>= 1;
        }
        return res;
      }
      if (this.isZero()) {
        if (o.re > 0) return new Complex(0, 0);
        throw new Error('Math ERROR');
      }
      return this.ln().mul(o).exp();
    }

    sin() {
      return new Complex(
        Math.sin(this.re) * Math.cosh(this.im),
        Math.cos(this.re) * Math.sinh(this.im)
      );
    }

    cos() {
      return new Complex(
        Math.cos(this.re) * Math.cosh(this.im),
        -Math.sin(this.re) * Math.sinh(this.im)
      );
    }

    tan() {
      return this.sin().div(this.cos());
    }

    format(settings = {}, forceFormat = null) {
      const fmt = forceFormat || settings.complexFormat || 'a+bi';
      const angleUnit = settings.angleUnit || 'Deg';
      if (fmt === 'r∠θ') {
        const r = this.abs();
        const th = this.arg(angleUnit);
        const rStr = rational.formatDecimal(r, settings);
        const thStr = rational.formatDecimal(th, settings);
        return `${rStr}∠${thStr}`;
      }
      const reZero = Math.abs(this.re) < 1e-13;
      const imZero = Math.abs(this.im) < 1e-13;
      if (imZero) return rational.formatDecimal(this.re, settings);
      const imAbs = Math.abs(this.im);
      const imStr = Math.abs(imAbs - 1) < 1e-13 ? 'i' : `${rational.formatDecimal(imAbs, settings)}i`;
      if (reZero) return this.im < 0 ? `-${imStr}` : imStr;
      const reStr = rational.formatDecimal(this.re, settings);
      return this.im < 0 ? `${reStr}-${imStr}` : `${reStr}+${imStr}`;
    }
  }

  return {
    Complex,
    angleToRad,
    radToAngle
  };
});
