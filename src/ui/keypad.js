(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CasioUI = root.CasioUI || {};
    Object.assign(root.CasioUI, factory());
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Function Grid: 6 columns per row (authentic fx-991EX layout)
  const FUNCTION_KEYS = [
    // Row 1 (6 keys)
    { id: 'optn', main: 'OPTN', shift: '', alpha: '', variant: 'fn-util' },
    { id: 'calc', main: 'CALC', shift: 'SOLVE', alpha: '=', variant: 'fn-util' },
    { id: 'xvar', main: 'x', shift: '', alpha: '', variant: 'fn-var' },
    { id: 'integ', main: '∫□', shift: 'd/dx', alpha: ':', variant: 'fn' },
    { id: 'inv', main: 'x⁻¹', shift: 'x!', alpha: '', variant: 'fn' },
    { id: 'abs_key', main: 'Abs', shift: 'Σ', alpha: 'Π', variant: 'fn' },

    // Row 2 (6 keys)
    { id: 'frac', main: '□/□', shift: 'a b/c', alpha: '', variant: 'fn' },
    { id: 'sqrt', main: '√□', shift: '³√□', alpha: '', variant: 'fn' },
    { id: 'sq', main: 'x²', shift: 'x³', alpha: '', variant: 'fn' },
    { id: 'pow', main: 'x^□', shift: 'ˣ√□', alpha: '', variant: 'fn' },
    { id: 'logab', main: 'log□', shift: '10^□', alpha: '', variant: 'fn' },
    { id: 'ln', main: 'ln', shift: 'e^□', alpha: '', variant: 'fn' },

    // Row 3 (6 keys)
    { id: 'neg', main: '(−)', shift: '∠', alpha: 'A', hexLabel: 'A', variant: 'fn' },
    { id: 'dms', main: '° ′ ″', shift: 'FACT', alpha: 'B', hexLabel: 'B', variant: 'fn' },
    { id: 'hyp', main: 'hyp', shift: 'log₁₀', alpha: 'C', hexLabel: 'C', variant: 'fn' },
    { id: 'sin', main: 'sin', shift: 'sin⁻¹', alpha: 'D', hexLabel: 'D', variant: 'fn' },
    { id: 'cos', main: 'cos', shift: 'cos⁻¹', alpha: 'E', hexLabel: 'E', variant: 'fn' },
    { id: 'tan', main: 'tan', shift: 'tan⁻¹', alpha: 'F', hexLabel: 'F', variant: 'fn' },

    // Row 4 (6 keys)
    { id: 'sto', main: 'STO', shift: 'RECALL', alpha: '', variant: 'fn' },
    { id: 'eng', main: 'ENG', shift: '←', alpha: 'i', variant: 'fn' },
    { id: 'lparen', main: '(', shift: '%', alpha: '', variant: 'fn' },
    { id: 'rparen', main: ')', shift: ',', alpha: 'x', variant: 'fn' },
    { id: 'sd', main: 'S⇔D', shift: 'f⇔d', alpha: 'y', variant: 'fn-accent' },
    { id: 'mplus', main: 'M+', shift: 'M−', alpha: 'M', variant: 'fn' }
  ];

  // Main Keypad: 5 columns x 4 rows
  const MAIN_KEYS = [
    // Row 5
    { id: 'k7', main: '7', shift: 'CONST', alpha: '', variant: 'num' },
    { id: 'k8', main: '8', shift: 'CONV', alpha: '', variant: 'num' },
    { id: 'k9', main: '9', shift: 'RESET', alpha: '', variant: 'num' },
    { id: 'del', main: 'DEL', shift: 'INS', alpha: '', variant: 'danger' },
    { id: 'ac', main: 'AC', shift: 'OFF', alpha: '', variant: 'danger-ac' },

    // Row 6
    { id: 'k4', main: '4', shift: '', alpha: '', variant: 'num' },
    { id: 'k5', main: '5', shift: '', alpha: '', variant: 'num' },
    { id: 'k6', main: '6', shift: '', alpha: '', variant: 'num' },
    { id: 'mul', main: '×', shift: 'nPr', alpha: '', variant: 'op' },
    { id: 'div', main: '÷', shift: 'nCr', alpha: '', variant: 'op' },

    // Row 7
    { id: 'k1', main: '1', shift: 'STAT', alpha: '', variant: 'num' },
    { id: 'k2', main: '2', shift: 'CMPLX', alpha: '', variant: 'num' },
    { id: 'k3', main: '3', shift: 'BASE', alpha: '', variant: 'num' },
    { id: 'add', main: '+', shift: 'Pol', alpha: '', variant: 'op' },
    { id: 'sub', main: '−', shift: 'Rec', alpha: '', variant: 'op' },

    // Row 8
    { id: 'k0', main: '0', shift: 'Rnd', alpha: '', variant: 'num' },
    { id: 'dot', main: '.', shift: 'Ran#', alpha: 'RanInt', variant: 'num' },
    { id: 'exp10', main: '×10ˣ', shift: 'π', alpha: 'e', variant: 'num' },
    { id: 'ans', main: 'Ans', shift: 'PreAns', alpha: '', variant: 'num' },
    { id: 'eq', main: '=', shift: '≈', alpha: '', variant: 'eq' }
  ];

  return {
    FUNCTION_KEYS,
    MAIN_KEYS
  };
});
