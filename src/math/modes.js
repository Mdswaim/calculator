(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./rational.js'), require('./complex.js'));
  } else {
    root.CasioMath = root.CasioMath || {};
    Object.assign(root.CasioMath, factory(root.CasioMath, root.CasioMath));
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (rational, complexMod) {
  'use strict';

  const { Fraction } = rational;
  const { Complex, radToAngle } = complexMod;

  // =========================================================================
  // 1. 47 CASIO fx-991EX SCIENTIFIC CONSTANTS (CODATA)
  // =========================================================================
  const CONSTANTS = [
    // Universal
    { code: '01', cat: 'Universal', symbol: 'mp', name: 'Proton mass', value: 1.672621777e-27, unit: 'kg' },
    { code: '02', cat: 'Universal', symbol: 'mn', name: 'Neutron mass', value: 1.674927351e-27, unit: 'kg' },
    { code: '03', cat: 'Universal', symbol: 'me', name: 'Electron mass', value: 9.10938291e-31, unit: 'kg' },
    { code: '04', cat: 'Universal', symbol: 'mμ', name: 'Muon mass', value: 1.883531475e-28, unit: 'kg' },
    { code: '05', cat: 'Universal', symbol: 'a0', name: 'Bohr radius', value: 5.2917721092e-11, unit: 'm' },
    { code: '06', cat: 'Universal', symbol: 'h', name: 'Planck constant', value: 6.62606957e-34, unit: 'J·s' },
    { code: '07', cat: 'Universal', symbol: 'μN', name: 'Nuclear magneton', value: 5.05078353e-27, unit: 'J/T' },
    { code: '08', cat: 'Universal', symbol: 'μB', name: 'Bohr magneton', value: 9.27400968e-24, unit: 'J/T' },
    { code: '09', cat: 'Universal', symbol: 'ħ', name: 'Reduced Planck const.', value: 1.054571726e-34, unit: 'J·s' },
    { code: '10', cat: 'Universal', symbol: 'α', name: 'Fine-structure const.', value: 7.2973525698e-3, unit: '' },
    { code: '11', cat: 'Universal', symbol: 're', name: 'Classical electron rad.', value: 2.8179403267e-15, unit: 'm' },
    { code: '12', cat: 'Universal', symbol: 'λc', name: 'Compton wavelength', value: 2.4263102389e-12, unit: 'm' },
    { code: '13', cat: 'Universal', symbol: 'γp', name: 'Proton gyromag. ratio', value: 2.675222005e8, unit: 's⁻¹T⁻¹' },
    { code: '14', cat: 'Universal', symbol: 'λcp', name: 'Proton Compton λ', value: 1.32140985623e-15, unit: 'm' },
    { code: '15', cat: 'Universal', symbol: 'λcn', name: 'Neutron Compton λ', value: 1.3195909068e-15, unit: 'm' },
    { code: '16', cat: 'Universal', symbol: 'R∞', name: 'Rydberg constant', value: 10973731.568539, unit: 'm⁻¹' },
    { code: '17', cat: 'Universal', symbol: 'u', name: 'Atomic mass constant', value: 1.660538921e-27, unit: 'kg' },
    { code: '18', cat: 'Universal', symbol: 'μp', name: 'Proton magnetic mom.', value: 1.410606743e-26, unit: 'J/T' },
    { code: '19', cat: 'Universal', symbol: 'μe', name: 'Electron magnetic mom.', value: -9.28476430e-24, unit: 'J/T' },
    { code: '20', cat: 'Universal', symbol: 'μn', name: 'Neutron magnetic mom.', value: -9.6623647e-27, unit: 'J/T' },
    { code: '21', cat: 'Universal', symbol: 'μμ', name: 'Muon magnetic mom.', value: -4.49044807e-26, unit: 'J/T' },
    // Electromagnetic
    { code: '22', cat: 'Electromagnetic', symbol: 'F', name: 'Faraday constant', value: 96485.3365, unit: 'C/mol' },
    { code: '23', cat: 'Electromagnetic', symbol: 'e_q', name: 'Elementary charge', value: 1.602176565e-19, unit: 'C' },
    { code: '24', cat: 'Electromagnetic', symbol: 'NA', name: 'Avogadro constant', value: 6.02214129e23, unit: 'mol⁻¹' },
    { code: '25', cat: 'Electromagnetic', symbol: 'k', name: 'Boltzmann constant', value: 1.3806488e-23, unit: 'J/K' },
    { code: '26', cat: 'Electromagnetic', symbol: 'Vm', name: 'Molar volume (ideal gas)', value: 0.022710953, unit: 'm³/mol' },
    { code: '27', cat: 'Electromagnetic', symbol: 'R', name: 'Molar gas constant', value: 8.3144621, unit: 'J/(mol·K)' },
    { code: '28', cat: 'Electromagnetic', symbol: 'c0', name: 'Speed of light in vacuum', value: 299792458, unit: 'm/s' },
    { code: '29', cat: 'Electromagnetic', symbol: 'c1', name: 'First radiation const.', value: 3.74177153e-16, unit: 'W·m²' },
    { code: '30', cat: 'Electromagnetic', symbol: 'c2', name: 'Second radiation const.', value: 0.014387770, unit: 'm·K' },
    { code: '31', cat: 'Electromagnetic', symbol: 'σ', name: 'Stefan-Boltzmann const.', value: 5.670373e-8, unit: 'W/(m²K⁴)' },
    { code: '32', cat: 'Electromagnetic', symbol: 'ε0', name: 'Electric constant', value: 8.854187817e-12, unit: 'F/m' },
    { code: '33', cat: 'Electromagnetic', symbol: 'μ0', name: 'Magnetic constant', value: 1.2566370614e-6, unit: 'N/A²' },
    { code: '34', cat: 'Electromagnetic', symbol: 'Φ0', name: 'Magnetic flux quantum', value: 2.067833758e-15, unit: 'Wb' },
    // Atomic & Nuclear / Physico-chemical
    { code: '35', cat: 'Adopted/Univ', symbol: 'g', name: 'Standard gravity', value: 9.80665, unit: 'm/s²' },
    { code: '36', cat: 'Electromagnetic', symbol: 'G0', name: 'Conductance quantum', value: 7.7480917346e-5, unit: 'S' },
    { code: '37', cat: 'Electromagnetic', symbol: 'Z0', name: 'Char. impedance of vac.', value: 376.730313461, unit: 'Ω' },
    { code: '38', cat: 'Phys-Chem', symbol: 't', name: 'Celsius temperature', value: 273.15, unit: 'K' },
    { code: '39', cat: 'Universal', symbol: 'G', name: 'Newtonian grav. const.', value: 6.67384e-11, unit: 'm³/(kg·s²)' },
    { code: '40', cat: 'Adopted', symbol: 'atm', name: 'Standard atmosphere', value: 101325, unit: 'Pa' },
    { code: '41', cat: 'Atomic', symbol: 'RKe', name: 'von Klitzing constant', value: 25812.8074434, unit: 'Ω' },
    { code: '42', cat: 'Atomic', symbol: 'KJ', name: 'Josephson constant', value: 4.83597870e14, unit: 'Hz/V' },
    { code: '43', cat: 'Phys-Chem', symbol: 'Mu', name: 'Molar mass constant', value: 1e-3, unit: 'kg/mol' },
    { code: '44', cat: 'Adopted', symbol: 'eV', name: 'Electron volt', value: 1.602176565e-19, unit: 'J' },
    { code: '45', cat: 'Phys-Chem', symbol: 'Da', name: 'Unified atomic mass', value: 1.660538921e-27, unit: 'kg' },
    { code: '46', cat: 'Universal', symbol: 'lP', name: 'Planck length', value: 1.616199e-35, unit: 'm' },
    { code: '47', cat: 'Universal', symbol: 'tP', name: 'Planck time', value: 5.39106e-44, unit: 's' }
  ];

  // =========================================================================
  // 2. 40 CASIO fx-991EX METRIC CONVERSIONS
  // =========================================================================
  const CONVERSIONS = [
    { code: '01', cat: 'Length', from: 'in', to: 'cm', fn: (x) => x * 2.54 },
    { code: '02', cat: 'Length', from: 'cm', to: 'in', fn: (x) => x / 2.54 },
    { code: '03', cat: 'Length', from: 'ft', to: 'm', fn: (x) => x * 0.3048 },
    { code: '04', cat: 'Length', from: 'm', to: 'ft', fn: (x) => x / 0.3048 },
    { code: '05', cat: 'Length', from: 'yd', to: 'm', fn: (x) => x * 0.9144 },
    { code: '06', cat: 'Length', from: 'm', to: 'yd', fn: (x) => x / 0.9144 },
    { code: '07', cat: 'Length', from: 'mile', to: 'km', fn: (x) => x * 1.609344 },
    { code: '08', cat: 'Length', from: 'km', to: 'mile', fn: (x) => x / 1.609344 },
    { code: '09', cat: 'Length', from: 'n mile', to: 'm', fn: (x) => x * 1852 },
    { code: '10', cat: 'Length', from: 'm', to: 'n mile', fn: (x) => x / 1852 },
    { code: '11', cat: 'Length', from: 'pc', to: 'km', fn: (x) => x * 3.085677581e13 },
    { code: '12', cat: 'Length', from: 'km', to: 'pc', fn: (x) => x / 3.085677581e13 },
    { code: '13', cat: 'Area', from: 'acre', to: 'm²', fn: (x) => x * 4046.8564224 },
    { code: '14', cat: 'Area', from: 'm²', to: 'acre', fn: (x) => x / 4046.8564224 },
    { code: '15', cat: 'Volume', from: 'gal(US)', to: 'L', fn: (x) => x * 3.785411784 },
    { code: '16', cat: 'Volume', from: 'L', to: 'gal(US)', fn: (x) => x / 3.785411784 },
    { code: '17', cat: 'Volume', from: 'gal(UK)', to: 'L', fn: (x) => x * 4.54609 },
    { code: '18', cat: 'Volume', from: 'L', to: 'gal(UK)', fn: (x) => x / 4.54609 },
    { code: '19', cat: 'Mass', from: 'oz', to: 'g', fn: (x) => x * 28.349523125 },
    { code: '20', cat: 'Mass', from: 'g', to: 'oz', fn: (x) => x / 28.349523125 },
    { code: '21', cat: 'Mass', from: 'lb', to: 'kg', fn: (x) => x * 0.45359237 },
    { code: '22', cat: 'Mass', from: 'kg', to: 'lb', fn: (x) => x / 0.45359237 },
    { code: '23', cat: 'Velocity', from: 'km/h', to: 'm/s', fn: (x) => x / 3.6 },
    { code: '24', cat: 'Velocity', from: 'm/s', to: 'km/h', fn: (x) => x * 3.6 },
    { code: '25', cat: 'Pressure', from: 'atm', to: 'Pa', fn: (x) => x * 101325 },
    { code: '26', cat: 'Pressure', from: 'Pa', to: 'atm', fn: (x) => x / 101325 },
    { code: '27', cat: 'Pressure', from: 'mmHg', to: 'Pa', fn: (x) => x * 133.322387415 },
    { code: '28', cat: 'Pressure', from: 'Pa', to: 'mmHg', fn: (x) => x / 133.322387415 },
    { code: '29', cat: 'Pressure', from: 'kgf/cm²', to: 'Pa', fn: (x) => x * 98066.5 },
    { code: '30', cat: 'Pressure', from: 'Pa', to: 'kgf/cm²', fn: (x) => x / 98066.5 },
    { code: '31', cat: 'Pressure', from: 'lbf/in²', to: 'kPa', fn: (x) => x * 6.894757293 },
    { code: '32', cat: 'Pressure', from: 'kPa', to: 'lbf/in²', fn: (x) => x / 6.894757293 },
    { code: '33', cat: 'Energy', from: 'kgf·m', to: 'J', fn: (x) => x * 9.80665 },
    { code: '34', cat: 'Energy', from: 'J', to: 'kgf·m', fn: (x) => x / 9.80665 },
    { code: '35', cat: 'Energy', from: 'J', to: 'cal', fn: (x) => x / 4.184 },
    { code: '36', cat: 'Energy', from: 'cal', to: 'J', fn: (x) => x * 4.184 },
    { code: '37', cat: 'Power', from: 'hp', to: 'kW', fn: (x) => x * 0.74569987158 },
    { code: '38', cat: 'Power', from: 'kW', to: 'hp', fn: (x) => x / 0.74569987158 },
    { code: '39', cat: 'Temp', from: '°F', to: '°C', fn: (x) => ((x - 32) * 5) / 9 },
    { code: '40', cat: 'Temp', from: '°C', to: '°F', fn: (x) => (x * 9) / 5 + 32 }
  ];

  // =========================================================================
  // 3. BASE-N ENGINE (32-bit signed two's complement)
  // =========================================================================
  const BaseNEngine = {
    RADIX: { DEC: 10, HEX: 16, BIN: 2, OCT: 8 },

    toInt32(val) {
      return val | 0;
    },

    format(val32, base) {
      const v = val32 | 0;
      if (base === 'DEC') return String(v);
      const u = v >>> 0;
      if (base === 'HEX') return u.toString(16).toUpperCase().padStart(8, '0');
      if (base === 'OCT') return u.toString(8).padStart(11, '0');
      if (base === 'BIN') {
        const raw = u.toString(2).padStart(32, '0');
        return raw.replace(/(.{4})/g, '$1 ').trim();
      }
      return String(v);
    },

    parseLiteral(str, defaultBase) {
      let s = str.trim().toUpperCase();
      let base = defaultBase;
      if (s.startsWith('0X') || s.startsWith('H')) {
        base = 'HEX';
        s = s.replace(/^(0X|H)/, '');
      } else if (s.startsWith('0B') || s.startsWith('B')) {
        base = 'BIN';
        s = s.replace(/^(0B|B)/, '');
      } else if (s.startsWith('0O') || s.startsWith('O')) {
        base = 'OCT';
        s = s.replace(/^(0O|O)/, '');
      } else if (s.startsWith('D')) {
        base = 'DEC';
        s = s.replace(/^D/, '');
      }
      const r = this.RADIX[base];
      const validRe = base === 'BIN' ? /^-?[01]+$/ : base === 'OCT' ? /^-?[0-7]+$/ : base === 'DEC' ? /^-?\d+$/ : /^-?[0-9A-F]+$/;
      if (!validRe.test(s)) throw new Error('Syntax ERROR');
      const n = parseInt(s, r);
      if (!Number.isFinite(n)) throw new Error('Math ERROR');
      return n | 0;
    },

    evaluate(expr, base = 'DEC', ans = 0) {
      // Tokenize base-n expression: numbers, Ans, +, -, *, /, (, ), and, or, xor, xnor, Not, Neg
      const tokens = [];
      let i = 0;
      const s = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').trim();
      while (i < s.length) {
        if (/\s/.test(s[i])) { i++; continue; }
        if ('+-*/()'.includes(s[i])) {
          tokens.push({ type: 'op', val: s[i] });
          i++;
          continue;
        }
        if (/[A-Za-z0-9_]/.test(s[i])) {
          let j = i;
          while (j < s.length && /[A-Za-z0-9_]/.test(s[j])) j++;
          const word = s.slice(i, j);
          const lower = word.toLowerCase();
          if (lower === 'ans') tokens.push({ type: 'num', val: ans | 0 });
          else if (['and', 'or', 'xor', 'xnor'].includes(lower)) tokens.push({ type: 'bitop', val: lower });
          else if (['not', 'neg'].includes(lower)) tokens.push({ type: 'fn', val: lower });
          else tokens.push({ type: 'num', val: this.parseLiteral(word, base) });
          i = j;
          continue;
        }
        throw new Error('Syntax ERROR');
      }

      let pos = 0;
      const peek = () => tokens[pos];
      const consume = () => tokens[pos++];

      const parseBitOr = () => {
        let left = parseBitXor();
        while (peek() && peek().type === 'bitop' && (peek().val === 'or' || peek().val === 'xnor')) {
          const op = consume().val;
          const right = parseBitXor();
          left = op === 'or' ? (left | right) : (~(left ^ right));
        }
        return left | 0;
      };

      const parseBitXor = () => {
        let left = parseBitAnd();
        while (peek() && peek().type === 'bitop' && peek().val === 'xor') {
          consume();
          left = left ^ parseBitAnd();
        }
        return left | 0;
      };

      const parseBitAnd = () => {
        let left = parseAddSub();
        while (peek() && peek().type === 'bitop' && peek().val === 'and') {
          consume();
          left = left & parseAddSub();
        }
        return left | 0;
      };

      const parseAddSub = () => {
        let left = parseMulDiv();
        while (peek() && peek().type === 'op' && (peek().val === '+' || peek().val === '-')) {
          const op = consume().val;
          const right = parseMulDiv();
          left = op === '+' ? ((left + right) | 0) : ((left - right) | 0);
        }
        return left | 0;
      };

      const parseMulDiv = () => {
        let left = parseUnary();
        while (peek() && peek().type === 'op' && (peek().val === '*' || peek().val === '/')) {
          const op = consume().val;
          const right = parseUnary();
          if (op === '*') left = Math.imul(left, right);
          else {
            if (right === 0) throw new Error('Math ERROR');
            left = Math.trunc(left / right) | 0;
          }
        }
        return left | 0;
      };

      const parseUnary = () => {
        const t = peek();
        if (!t) throw new Error('Syntax ERROR');
        if (t.type === 'op' && t.val === '-') { consume(); return (-parseUnary()) | 0; }
        if (t.type === 'op' && t.val === '+') { consume(); return parseUnary() | 0; }
        if (t.type === 'fn') {
          consume();
          const v = parsePrimary();
          return t.val === 'not' ? (~v) : ((-v) | 0);
        }
        return parsePrimary();
      };

      const parsePrimary = () => {
        const t = peek();
        if (!t) throw new Error('Syntax ERROR');
        if (t.type === 'num') { consume(); return t.val; }
        if (t.type === 'op' && t.val === '(') {
          consume();
          const val = parseBitOr();
          if (!peek() || peek().val !== ')') throw new Error('Syntax ERROR');
          consume();
          return val;
        }
        throw new Error('Syntax ERROR');
      };

      const res = parseBitOr();
      if (pos < tokens.length) throw new Error('Syntax ERROR');
      return res | 0;
    }
  };

  // =========================================================================
  // 4. MATRIX ENGINE (up to 4x4)
  // =========================================================================
  const MatrixEngine = {
    create(rows, cols, fill = 0) {
      return Array.from({ length: rows }, () => Array(cols).fill(fill));
    },

    clone(m) {
      return m.map((r) => r.slice());
    },

    identity(n) {
      const m = this.create(n, n, 0);
      for (let i = 0; i < n; i++) m[i][i] = 1;
      return m;
    },

    add(A, B) {
      if (A.length !== B.length || A[0].length !== B[0].length) throw new Error('Dimension ERROR');
      return A.map((row, i) => row.map((v, j) => v + B[i][j]));
    },

    sub(A, B) {
      if (A.length !== B.length || A[0].length !== B[0].length) throw new Error('Dimension ERROR');
      return A.map((row, i) => row.map((v, j) => v - B[i][j]));
    },

    scale(A, k) {
      return A.map((row) => row.map((v) => v * k));
    },

    mul(A, B) {
      if (A[0].length !== B.length) throw new Error('Dimension ERROR');
      const rows = A.length, cols = B[0].length, inner = B.length;
      const out = this.create(rows, cols, 0);
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          let sum = 0;
          for (let k = 0; k < inner; k++) sum += A[i][k] * B[k][j];
          out[i][j] = Math.abs(sum) < 1e-13 ? 0 : sum;
        }
      }
      return out;
    },

    transpose(A) {
      const rows = A.length, cols = A[0].length;
      const out = this.create(cols, rows, 0);
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) out[j][i] = A[i][j];
      }
      return out;
    },

    det(A) {
      const n = A.length;
      if (n !== A[0].length) throw new Error('Dimension ERROR');
      const M = this.clone(A);
      let d = 1;
      for (let i = 0; i < n; i++) {
        let pivot = i;
        for (let r = i + 1; r < n; r++) {
          if (Math.abs(M[r][i]) > Math.abs(M[pivot][i])) pivot = r;
        }
        if (Math.abs(M[pivot][i]) < 1e-12) return 0;
        if (pivot !== i) {
          [M[i], M[pivot]] = [M[pivot], M[i]];
          d = -d;
        }
        d *= M[i][i];
        for (let r = i + 1; r < n; r++) {
          const factor = M[r][i] / M[i][i];
          for (let c = i; c < n; c++) M[r][c] -= factor * M[i][c];
        }
      }
      return Math.abs(d) < 1e-13 ? 0 : d;
    },

    inverse(A) {
      const n = A.length;
      if (n !== A[0].length) throw new Error('Dimension ERROR');
      const M = A.map((r, i) => [...r, ...this.identity(n)[i]]);
      for (let i = 0; i < n; i++) {
        let pivot = i;
        for (let r = i + 1; r < n; r++) {
          if (Math.abs(M[r][i]) > Math.abs(M[pivot][i])) pivot = r;
        }
        if (Math.abs(M[pivot][i]) < 1e-12) throw new Error('Math ERROR');
        if (pivot !== i) [M[i], M[pivot]] = [M[pivot], M[i]];
        const div = M[i][i];
        for (let c = 0; c < 2 * n; c++) M[i][c] /= div;
        for (let r = 0; r < n; r++) {
          if (r === i) continue;
          const factor = M[r][i];
          for (let c = 0; c < 2 * n; c++) M[r][c] -= factor * M[i][c];
        }
      }
      return M.map((r) => r.slice(n).map((v) => (Math.abs(v) < 1e-13 ? 0 : v)));
    },

    pow(A, exp) {
      if (A.length !== A[0].length || !Number.isInteger(exp)) throw new Error('Dimension ERROR');
      if (exp === 0) return this.identity(A.length);
      if (exp < 0) return this.pow(this.inverse(A), -exp);
      let res = this.identity(A.length);
      let base = this.clone(A);
      let e = exp;
      while (e > 0) {
        if (e & 1) res = this.mul(res, base);
        base = this.mul(base, base);
        e >>= 1;
      }
      return res;
    },

    rref(A, fullReduce = true) {
      const rows = A.length, cols = A[0].length;
      const M = this.clone(A);
      let lead = 0;
      for (let r = 0; r < rows; r++) {
        if (cols <= lead) break;
        let i = r;
        while (Math.abs(M[i][lead]) < 1e-12) {
          i++;
          if (i === rows) {
            i = r;
            lead++;
            if (cols === lead) return M;
          }
        }
        [M[i], M[r]] = [M[r], M[i]];
        const val = M[r][lead];
        for (let j = 0; j < cols; j++) M[r][j] /= val;
        for (let k = fullReduce ? 0 : r + 1; k < rows; k++) {
          if (k === r) continue;
          const factor = M[k][lead];
          for (let j = 0; j < cols; j++) M[k][j] -= factor * M[r][j];
        }
        lead++;
      }
      return M.map((row) => row.map((v) => (Math.abs(v) < 1e-12 ? 0 : v)));
    }
  };

  // =========================================================================
  // 5. VECTOR ENGINE (2D / 3D)
  // =========================================================================
  const VectorEngine = {
    add(a, b) {
      if (a.length !== b.length) throw new Error('Dimension ERROR');
      return a.map((v, i) => v + b[i]);
    },
    sub(a, b) {
      if (a.length !== b.length) throw new Error('Dimension ERROR');
      return a.map((v, i) => v - b[i]);
    },
    scale(a, k) {
      return a.map((v) => v * k);
    },
    dot(a, b) {
      if (a.length !== b.length) throw new Error('Dimension ERROR');
      return a.reduce((s, v, i) => s + v * b[i], 0);
    },
    cross(a, b) {
      if (a.length !== b.length) throw new Error('Dimension ERROR');
      if (a.length === 2) {
        // Casio treats 2D cross product as 3D with z=0 -> [0, 0, ax*by - ay*bx] or scalar z
        return [0, 0, a[0] * b[1] - a[1] * b[0]];
      }
      if (a.length === 3) {
        return [
          a[1] * b[2] - a[2] * b[1],
          a[2] * b[0] - a[0] * b[2],
          a[0] * b[1] - a[1] * b[0]
        ];
      }
      throw new Error('Dimension ERROR');
    },
    abs(a) {
      return Math.hypot(...a);
    },
    unit(a) {
      const m = this.abs(a);
      if (m === 0) throw new Error('Math ERROR');
      return a.map((v) => v / m);
    },
    angle(a, b, angleUnit = 'Deg') {
      const ma = this.abs(a), mb = this.abs(b);
      if (ma === 0 || mb === 0) throw new Error('Math ERROR');
      const cos = Math.max(-1, Math.min(1, this.dot(a, b) / (ma * mb)));
      return radToAngle(Math.acos(cos), angleUnit);
    }
  };

  // =========================================================================
  // 6. STATISTICS & REGRESSION ENGINE
  // =========================================================================
  function solveLinearRaw(A, b) {
    const n = A.length;
    const M = A.map((r, i) => [...r, b[i]]);
    for (let i = 0; i < n; i++) {
      let pivot = i;
      for (let r = i + 1; r < n; r++) {
        if (Math.abs(M[r][i]) > Math.abs(M[pivot][i])) pivot = r;
      }
      if (Math.abs(M[pivot][i]) < 1e-13) throw new Error('Math ERROR');
      [M[i], M[pivot]] = [M[pivot], M[i]];
      const div = M[i][i];
      for (let c = i; c <= n; c++) M[i][c] /= div;
      for (let r = 0; r < n; r++) {
        if (r === i) continue;
        const f = M[r][i];
        for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c];
      }
    }
    return M.map((r) => r[n]);
  }

  function quantile(sortedVals, q) {
    if (sortedVals.length === 0) return NaN;
    if (sortedVals.length === 1) return sortedVals[0];
    const pos = q * (sortedVals.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    if (lo === hi) return sortedVals[lo];
    return sortedVals[lo] + (sortedVals[hi] - sortedVals[lo]) * (pos - lo);
  }

  const StatsEngine = {
    // types: '1-VAR', 'LINEAR', 'QUAD', 'LOG', 'EXP_E', 'EXP_AB', 'POWER', 'INVERSE'
    compute1Var(rows, useFreq = false) {
      const expanded = [];
      let n = 0, sumX = 0, sumX2 = 0;
      for (const row of rows) {
        const x = Number(row.x);
        const f = useFreq ? Number(row.freq ?? 1) : 1;
        if (!Number.isFinite(x) || !Number.isFinite(f) || f < 0) continue;
        n += f;
        sumX += x * f;
        sumX2 += x * x * f;
        if (Number.isInteger(f) && f <= 5000) {
          for (let k = 0; k < f; k++) expanded.push(x);
        } else if (f > 0) {
          expanded.push(x);
        }
      }
      if (n <= 0) throw new Error('Data ERROR');
      expanded.sort((a, b) => a - b);
      const mean = sumX / n;
      const popVar = Math.max(0, sumX2 / n - mean * mean);
      const popSd = Math.sqrt(popVar);
      const sampVar = n > 1 ? Math.max(0, (sumX2 - (sumX * sumX) / n) / (n - 1)) : NaN;
      const sampSd = n > 1 ? Math.sqrt(sampVar) : NaN;
      const mid = Math.floor(expanded.length / 2);
      const med = quantile(expanded, 0.5);
      const lowerHalf = expanded.slice(0, mid);
      const upperHalf = expanded.length % 2 === 0 ? expanded.slice(mid) : expanded.slice(mid + 1);
      const q1 = lowerHalf.length ? quantile(lowerHalf, 0.5) : expanded[0];
      const q3 = upperHalf.length ? quantile(upperHalf, 0.5) : expanded[expanded.length - 1];
      return {
        n, mean, sumX, sumX2,
        popVar, popSd, sampVar, sampSd,
        minX: expanded[0], q1, med, q3, maxX: expanded[expanded.length - 1]
      };
    },

    compute2VarAndReg(rows, type = 'LINEAR', useFreq = false) {
      const pts = [];
      for (const row of rows) {
        const x = Number(row.x);
        const y = Number(row.y);
        const f = useFreq ? Number(row.freq ?? 1) : 1;
        if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(f) && f > 0) {
          pts.push({ x, y, f });
        }
      }
      if (pts.length < 2) throw new Error('Data ERROR');
      let n = 0, sumX = 0, sumX2 = 0, sumY = 0, sumY2 = 0, sumXY = 0, sumX3 = 0, sumX2Y = 0, sumX4 = 0;
      for (const { x, y, f } of pts) {
        n += f;
        sumX += f * x;
        sumX2 += f * x * x;
        sumX3 += f * x * x * x;
        sumX4 += f * x * x * x * x;
        sumY += f * y;
        sumY2 += f * y * y;
        sumXY += f * x * y;
        sumX2Y += f * x * x * y;
      }
      const meanX = sumX / n;
      const meanY = sumY / n;

      // Transform for regression type
      const linearFit = (pairs) => {
        let N = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
        for (const { tx, ty, f } of pairs) {
          N += f;
          sx += f * tx;
          sy += f * ty;
          sxx += f * tx * tx;
          syy += f * ty * ty;
          sxy += f * tx * ty;
        }
        const den = N * sxx - sx * sx;
        if (Math.abs(den) < 1e-14) throw new Error('Math ERROR');
        const b = (N * sxy - sx * sy) / den;
        const a = (sy - b * sx) / N;
        const rDen = Math.sqrt(Math.max(0, (N * sxx - sx * sx) * (N * syy - sy * sy)));
        const r = rDen === 0 ? 1 : (N * sxy - sx * sy) / rDen;
        return { a, b, r, r2: r * r };
      };

      let reg = {};
      if (type === 'LINEAR') {
        const fit = linearFit(pts.map((p) => ({ tx: p.x, ty: p.y, f: p.f })));
        reg = { ...fit, formula: 'y = a + bx', predictY: (x) => fit.a + fit.b * x, predictX: (y) => (y - fit.a) / fit.b };
      } else if (type === 'QUAD') {
        if (pts.length < 3) throw new Error('Data ERROR');
        // Casio convention: y = a + bx + cx^2
        const [a, b, c] = solveLinearRaw([
          [n, sumX, sumX2],
          [sumX, sumX2, sumX3],
          [sumX2, sumX3, sumX4]
        ], [sumY, sumXY, sumX2Y]);
        // Compute R^2
        let ssRes = 0, ssTot = 0;
        for (const { x, y, f } of pts) {
          const yh = a + b * x + c * x * x;
          ssRes += f * (y - yh) ** 2;
          ssTot += f * (y - meanY) ** 2;
        }
        const r2 = ssTot === 0 ? 1 : Math.max(0, 1 - ssRes / ssTot);
        reg = {
          a, b, c, r: Math.sqrt(r2), r2,
          formula: 'y = a + bx + cx²',
          predictY: (x) => a + b * x + c * x * x,
          predictX: (y) => {
            // cx^2 + bx + (a - y) = 0
            if (Math.abs(c) < 1e-14) return (y - a) / b;
            const disc = b * b - 4 * c * (a - y);
            if (disc < 0) throw new Error('Math ERROR');
            return (-b + Math.sqrt(disc)) / (2 * c);
          }
        };
      } else if (type === 'LOG') {
        for (const p of pts) if (p.x <= 0) throw new Error('Math ERROR');
        const fit = linearFit(pts.map((p) => ({ tx: Math.log(p.x), ty: p.y, f: p.f })));
        reg = { ...fit, formula: 'y = a + b·ln(x)', predictY: (x) => fit.a + fit.b * Math.log(x), predictX: (y) => Math.exp((y - fit.a) / fit.b) };
      } else if (type === 'EXP_E') {
        for (const p of pts) if (p.y <= 0) throw new Error('Math ERROR');
        const fit = linearFit(pts.map((p) => ({ tx: p.x, ty: Math.log(p.y), f: p.f })));
        const a = Math.exp(fit.a);
        const b = fit.b;
        reg = { a, b, r: fit.r, r2: fit.r2, formula: 'y = a·e^(bx)', predictY: (x) => a * Math.exp(b * x), predictX: (y) => Math.log(y / a) / b };
      } else if (type === 'EXP_AB') {
        for (const p of pts) if (p.y <= 0) throw new Error('Math ERROR');
        const fit = linearFit(pts.map((p) => ({ tx: p.x, ty: Math.log(p.y), f: p.f })));
        const a = Math.exp(fit.a);
        const b = Math.exp(fit.b);
        reg = { a, b, r: fit.r, r2: fit.r2, formula: 'y = a·b^x', predictY: (x) => a * Math.pow(b, x), predictX: (y) => Math.log(y / a) / Math.log(b) };
      } else if (type === 'POWER') {
        for (const p of pts) if (p.x <= 0 || p.y <= 0) throw new Error('Math ERROR');
        const fit = linearFit(pts.map((p) => ({ tx: Math.log(p.x), ty: Math.log(p.y), f: p.f })));
        const a = Math.exp(fit.a);
        const b = fit.b;
        reg = { a, b, r: fit.r, r2: fit.r2, formula: 'y = a·x^b', predictY: (x) => a * Math.pow(x, b), predictX: (y) => Math.pow(y / a, 1 / b) };
      } else if (type === 'INVERSE') {
        for (const p of pts) if (p.x === 0) throw new Error('Math ERROR');
        const fit = linearFit(pts.map((p) => ({ tx: 1 / p.x, ty: p.y, f: p.f })));
        reg = { ...fit, formula: 'y = a + b/x', predictY: (x) => fit.a + fit.b / x, predictX: (y) => fit.b / (y - fit.a) };
      }

      return {
        n, meanX, sumX, sumX2,
        meanY, sumY, sumY2, sumXY, sumX3, sumX2Y, sumX4,
        popSdX: Math.sqrt(Math.max(0, sumX2 / n - meanX * meanX)),
        sampSdX: n > 1 ? Math.sqrt(Math.max(0, (sumX2 - (sumX * sumX) / n) / (n - 1))) : NaN,
        popSdY: Math.sqrt(Math.max(0, sumY2 / n - meanY * meanY)),
        sampSdY: n > 1 ? Math.sqrt(Math.max(0, (sumY2 - (sumY * sumY) / n) / (n - 1))) : NaN,
        reg,
        pts
      };
    }
  };

  // =========================================================================
  // 7. DISTRIBUTION ENGINE
  // =========================================================================
  function erf(x) {
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return sign * y;
  }

  function normCdf(z) {
    return 0.5 * (1 + erf(z / Math.SQRT2));
  }

  // Peter John Acklam's inverse standard normal CDF (accurate to ~1.15e-9)
  function invNormCdf(p) {
    if (p <= 0 || p >= 1) throw new Error('Math ERROR');
    const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
    const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
    const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
    const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
    const pLow = 0.02425;
    const pHigh = 1 - pLow;
    let q, r;
    if (p < pLow) {
      q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    } else if (p <= pHigh) {
      q = p - 0.5;
      r = q * q;
      return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
        (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    } else {
      q = Math.sqrt(-2 * Math.log(1 - p));
      return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
  }

  function logGamma(z) {
    const g = 7;
    const p = [
      0.99999999999980993, 676.5203681218851, -1259.1392167224028,
      771.32342877765313, -176.61502916214059, 12.507343278686905,
      -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
    ];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
    z -= 1;
    let x = p[0];
    for (let i = 1; i < g + 2; i++) x += p[i] / (z + i);
    const t = z + g + 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }

  const DistEngine = {
    normalPD(x, sigma, mu) {
      if (sigma <= 0) throw new Error('Math ERROR');
      const z = (x - mu) / sigma;
      return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
    },
    normalCD(lower, upper, sigma, mu) {
      if (sigma <= 0) throw new Error('Math ERROR');
      if (upper < lower) return 0;
      return normCdf((upper - mu) / sigma) - normCdf((lower - mu) / sigma);
    },
    invNormal(area, sigma, mu) {
      if (sigma <= 0 || area <= 0 || area >= 1) throw new Error('Math ERROR');
      return mu + sigma * invNormCdf(area);
    },
    binomialPD(x, N, p) {
      if (!Number.isInteger(N) || N < 0 || p < 0 || p > 1) throw new Error('Math ERROR');
      if (!Number.isInteger(x) || x < 0 || x > N) return 0;
      if (p === 0) return x === 0 ? 1 : 0;
      if (p === 1) return x === N ? 1 : 0;
      const logC = logGamma(N + 1) - logGamma(x + 1) - logGamma(N - x + 1);
      return Math.exp(logC + x * Math.log(p) + (N - x) * Math.log(1 - p));
    },
    binomialCD(x, N, p) {
      if (!Number.isInteger(N) || N < 0 || p < 0 || p > 1) throw new Error('Math ERROR');
      const kMax = Math.floor(x);
      if (kMax < 0) return 0;
      if (kMax >= N) return 1;
      let sum = 0;
      for (let k = 0; k <= kMax; k++) sum += this.binomialPD(k, N, p);
      return Math.min(1, sum);
    },
    poissonPD(x, lambda) {
      if (lambda <= 0) throw new Error('Math ERROR');
      if (!Number.isInteger(x) || x < 0) return 0;
      return Math.exp(x * Math.log(lambda) - lambda - logGamma(x + 1));
    },
    poissonCD(x, lambda) {
      if (lambda <= 0) throw new Error('Math ERROR');
      const kMax = Math.floor(x);
      if (kMax < 0) return 0;
      let sum = 0;
      for (let k = 0; k <= kMax; k++) sum += this.poissonPD(k, lambda);
      return Math.min(1, sum);
    }
  };

  // =========================================================================
  // 8. EQUATION & INEQUALITY ENGINE
  // =========================================================================
  const EquationEngine = {
    solveSimultaneous(matrixA, vectorB) {
      const n = matrixA.length;
      const aug = matrixA.map((r, i) => [...r, vectorB[i]]);
      const rref = MatrixEngine.rref(aug, true);
      // Check rank & consistency
      let rankA = 0, rankAug = 0;
      for (let r = 0; r < n; r++) {
        const nonZeroA = rref[r].slice(0, n).some((v) => Math.abs(v) > 1e-10);
        const nonZeroB = Math.abs(rref[r][n]) > 1e-10;
        if (nonZeroA) rankA++;
        if (nonZeroA || nonZeroB) rankAug++;
      }
      if (rankAug > rankA) return { status: 'NO_SOLUTION', roots: [] };
      if (rankA < n) return { status: 'INFINITE_SOLUTIONS', roots: [] };
      const roots = rref.map((r) => (Math.abs(r[n]) < 1e-12 ? 0 : r[n]));
      return { status: 'UNIQUE', roots };
    },

    solvePolynomial(coeffs) {
      // coeffs = [a_n, a_{n-1}, ..., a_0] for a_n x^n + ... + a_0 = 0
      let c = coeffs.slice();
      while (c.length > 1 && Math.abs(c[0]) < 1e-14) c.shift();
      const deg = c.length - 1;
      if (deg <= 0) return { status: Math.abs(c[0]) < 1e-14 ? 'ALL_REALS' : 'NO_SOLUTION', roots: [] };
      if (deg === 1) {
        return { status: 'OK', roots: [new Complex(-c[1] / c[0], 0)] };
      }
      if (deg === 2) {
        const [a, b, k] = c;
        const disc = b * b - 4 * a * k;
        const vx = -b / (2 * a);
        const vy = a * vx * vx + b * vx + k;
        const extremum = { type: a > 0 ? 'Minimum' : 'Maximum', x: vx, y: vy };
        if (disc >= 0) {
          const sq = Math.sqrt(disc);
          return {
            status: 'OK',
            roots: [new Complex((-b + sq) / (2 * a), 0), new Complex((-b - sq) / (2 * a), 0)],
            extremum
          };
        }
        const sq = Math.sqrt(-disc);
        return {
          status: 'OK',
          roots: [new Complex(-b / (2 * a), sq / (2 * a)), new Complex(-b / (2 * a), -sq / (2 * a))],
          extremum
        };
      }
      // Degree 3 or 4: Aberth-Ehrlich method on monic polynomial
      const lead = c[0];
      const monic = c.map((v) => v / lead);
      const evalPoly = (z) => {
        let val = new Complex(1, 0);
        for (let i = 1; i < monic.length; i++) {
          val = val.mul(z).add(new Complex(monic[i], 0));
        }
        return val;
      };
      const evalDeriv = (z) => {
        let val = new Complex(deg, 0);
        for (let i = 1; i < deg; i++) {
          val = val.mul(z).add(new Complex(monic[i] * (deg - i), 0));
        }
        return val;
      };

      const radius = 1 + Math.max(...monic.slice(1).map(Math.abs));
      const roots = Array.from({ length: deg }, (_, k) => {
        const angle = (2 * Math.PI * k) / deg + 0.37;
        return new Complex(radius * 0.6 * Math.cos(angle), radius * 0.6 * Math.sin(angle));
      });

      for (let iter = 0; iter < 120; iter++) {
        let maxStep = 0;
        for (let i = 0; i < deg; i++) {
          const pz = evalPoly(roots[i]);
          const dpz = evalDeriv(roots[i]);
          if (pz.abs() < 1e-14) continue;
          let sumInv = new Complex(0, 0);
          for (let j = 0; j < deg; j++) {
            if (i === j) continue;
            const diff = roots[i].sub(roots[j]);
            if (!diff.isZero()) sumInv = sumInv.add(new Complex(1, 0).div(diff));
          }
          const w = dpz.isZero()
            ? pz
            : pz.div(dpz.sub(pz.mul(sumInv)));
          roots[i] = roots[i].sub(w);
          maxStep = Math.max(maxStep, w.abs());
        }
        if (maxStep < 1e-13) break;
      }

      // Snap tiny imaginary noise to 0, polish real roots
      const cleaned = roots.map((z) => (Math.abs(z.im) < 1e-8 ? new Complex(z.re, 0) : z));
      cleaned.sort((a, b) => (Math.abs(a.im) - Math.abs(b.im)) || (b.re - a.re));
      return { status: 'OK', roots: cleaned };
    },

    solveInequality(coeffs, op) {
      // op: '>' | '<' | '>=' | '<='
      const evalAt = (x) => coeffs.reduce((acc, c) => acc * x + c, 0);
      const polyRes = this.solvePolynomial(coeffs);
      if (polyRes.status === 'ALL_REALS') {
        const holds = op === '>=' || op === '<=';
        return { allReals: holds, noSolution: !holds, intervals: [] };
      }
      if (polyRes.status === 'NO_SOLUTION') {
        const v = coeffs[coeffs.length - 1];
        const holds = (op === '>' && v > 0) || (op === '<' && v < 0) || (op === '>=' && v >= 0) || (op === '<=' && v <= 0);
        return { allReals: holds, noSolution: !holds, intervals: [] };
      }

      const realRoots = polyRes.roots
        .filter((r) => r.isReal())
        .map((r) => r.re)
        .sort((a, b) => a - b);

      // Deduplicate close roots
      const uniqueRoots = [];
      for (const r of realRoots) {
        if (uniqueRoots.length === 0 || Math.abs(r - uniqueRoots[uniqueRoots.length - 1]) > 1e-7) {
          uniqueRoots.push(r);
        }
      }

      const inclusive = op === '>=' || op === '<=';
      const checkSample = (val) => {
        if (op === '>' || op === '>=') return val > 0;
        return val < 0;
      };

      const pts = [-Infinity, ...uniqueRoots, Infinity];
      const intervals = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        let sample;
        if (a === -Infinity && b === Infinity) sample = 0;
        else if (a === -Infinity) sample = b - 1;
        else if (b === Infinity) sample = a + 1;
        else sample = (a + b) / 2;

        if (checkSample(evalAt(sample))) {
          intervals.push({
            left: a,
            right: b,
            leftClosed: a !== -Infinity && inclusive,
            rightClosed: b !== Infinity && inclusive
          });
        }
      }

      // Merge adjacent intervals if inclusive and root is shared
      const merged = [];
      for (const iv of intervals) {
        if (merged.length > 0 && inclusive && Math.abs(merged[merged.length - 1].right - iv.left) < 1e-9) {
          merged[merged.length - 1].right = iv.right;
          merged[merged.length - 1].rightClosed = iv.rightClosed;
        } else {
          merged.push({ ...iv });
        }
      }

      // Also check isolated point roots when inclusive (e.g. x^2 <= 0 -> x = 0)
      if (inclusive) {
        for (const r of uniqueRoots) {
          const covered = merged.some((iv) => r >= iv.left - 1e-9 && r <= iv.right + 1e-9);
          if (!covered) {
            merged.push({ left: r, right: r, leftClosed: true, rightClosed: true, point: true });
          }
        }
        merged.sort((a, b) => a.left - b.left);
      }

      if (merged.length === 1 && merged[0].left === -Infinity && merged[0].right === Infinity) {
        return { allReals: true, noSolution: false, intervals: merged, roots: uniqueRoots };
      }
      if (merged.length === 0) {
        return { allReals: false, noSolution: true, intervals: [], roots: uniqueRoots };
      }
      return { allReals: false, noSolution: false, intervals: merged, roots: uniqueRoots };
    }
  };

  // =========================================================================
  // 9. RATIO ENGINE
  // =========================================================================
  const RatioEngine = {
    // mode: 'LEFT' => A:B = X:D  |  'RIGHT' => A:B = C:X
    solve(mode, a, b, cOrD) {
      if (mode === 'LEFT') {
        // A/B = X/D => X = (A * D) / B
        if (b === 0) throw new Error('Math ERROR');
        return (a * cOrD) / b;
      } else {
        // A/B = C/X => X = (B * C) / A
        if (a === 0) throw new Error('Math ERROR');
        return (b * cOrD) / a;
      }
    }
  };

  // =========================================================================
  // 10. SPREADSHEET ENGINE (A1:E45)
  // =========================================================================
  const SpreadsheetEngine = {
    COLS: ['A', 'B', 'C', 'D', 'E'],
    ROWS: 45,

    parseRef(ref) {
      const m = ref.toUpperCase().match(/^\$?([A-E])\$?(\d+)$/);
      if (!m) return null;
      const col = this.COLS.indexOf(m[1]);
      const row = Number(m[2]) - 1;
      if (col < 0 || row < 0 || row >= this.ROWS) return null;
      return { col, row, key: `${m[1]}${row + 1}` };
    },

    expandRange(rangeStr) {
      const parts = rangeStr.split(':');
      if (parts.length !== 2) return null;
      const start = this.parseRef(parts[0].trim());
      const end = this.parseRef(parts[1].trim());
      if (!start || !end) return null;
      const keys = [];
      const r0 = Math.min(start.row, end.row), r1 = Math.max(start.row, end.row);
      const c0 = Math.min(start.col, end.col), c1 = Math.max(start.col, end.col);
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) keys.push(`${this.COLS[c]}${r + 1}`);
      }
      return keys;
    },

    evaluateAll(cells, scalarEval) {
      // cells: { A1: "=B1+2", B1: "5", ... }
      const cache = new Map();
      const visiting = new Set();

      const evalCell = (key) => {
        if (cache.has(key)) return cache.get(key);
        if (visiting.has(key)) throw new Error('Circular REF');
        const raw = (cells[key] ?? '').trim();
        if (!raw) {
          cache.set(key, 0);
          return 0;
        }
        visiting.add(key);
        try {
          let val;
          if (raw.startsWith('=')) {
            let expr = raw.slice(1).trim();
            // Replace range functions: SUM, MEAN, MIN, MAX
            expr = expr.replace(/\b(SUM|MEAN|MIN|MAX)\s*\(([^()]+)\)/gi, (_, fn, arg) => {
              const keys = arg.includes(':') ? this.expandRange(arg) : arg.split(',').map((s) => s.trim());
              if (!keys || keys.length === 0) throw new Error('Syntax ERROR');
              const vals = keys.map((k) => {
                const parsed = this.parseRef(k);
                return parsed ? evalCell(parsed.key) : Number(k);
              });
              const f = fn.toUpperCase();
              if (f === 'SUM') return String(vals.reduce((a, b) => a + b, 0));
              if (f === 'MEAN') return String(vals.reduce((a, b) => a + b, 0) / vals.length);
              if (f === 'MIN') return String(Math.min(...vals));
              if (f === 'MAX') return String(Math.max(...vals));
              return '0';
            });
            // Replace cell refs ($A$1 or A1)
            expr = expr.replace(/\$?[A-E]\$?\d+\b/gi, (ref) => {
              const parsed = this.parseRef(ref);
              if (!parsed) throw new Error('Syntax ERROR');
              return `(${evalCell(parsed.key)})`;
            });
            val = scalarEval(expr);
          } else {
            val = Number(raw);
            if (!Number.isFinite(val)) val = scalarEval(raw);
          }
          cache.set(key, val);
          return val;
        } finally {
          visiting.delete(key);
        }
      };

      const results = {};
      for (const key of Object.keys(cells)) {
        if (!cells[key] || !cells[key].trim()) continue;
        try {
          results[key] = { ok: true, value: evalCell(key) };
        } catch (err) {
          results[key] = { ok: false, error: err.message || 'ERROR' };
        }
      }
      return results;
    }
  };

  return {
    CONSTANTS,
    CONVERSIONS,
    BaseNEngine,
    MatrixEngine,
    VectorEngine,
    StatsEngine,
    DistEngine,
    EquationEngine,
    RatioEngine,
    SpreadsheetEngine
  };
});
