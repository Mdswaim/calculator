(function () {
  'use strict';

  const rational = window.CasioMath;
  const complexMod = window.CasioMath;
  const modes = window.CasioMath;
  const parser = window.CasioMath;
  const UI = window.CasioUI;

  const {
    Fraction, primeFactorize, formatPrimeFactors, formatDMS, formatDecimal,
    CONSTANTS, CONVERSIONS, BaseNEngine, MatrixEngine, VectorEngine,
    StatsEngine, DistEngine, EquationEngine, RatioEngine, SpreadsheetEngine,
    Complex
  } = { ...rational, ...modes, ...complexMod };

  // =========================================================================
  // APPLICATION STATE
  // =========================================================================
  const MODES = [
    { id: 'COMP', num: '1', icon: '+-×÷', name: 'Calculate', tag: 'COMP' },
    { id: 'CMPLX', num: '2', icon: 'a+bi', name: 'Complex', tag: 'CMPLX' },
    { id: 'BASE-N', num: '3', icon: '01AF', name: 'Base-N', tag: 'BASE-N' },
    { id: 'MATRIX', num: '4', icon: '[Mat]', name: 'Matrix', tag: 'MATRIX' },
    { id: 'VECTOR', num: '5', icon: 'Vct→', name: 'Vector', tag: 'VECTOR' },
    { id: 'STAT', num: '6', icon: 'Σx²', name: 'Statistics', tag: 'STAT' },
    { id: 'DIST', num: '7', icon: 'N(μ,σ)', name: 'Distribution', tag: 'DIST' },
    { id: 'SPREADSHEET', num: '8', icon: 'A1:E', name: 'Spreadsheet', tag: 'SHEET' },
    { id: 'TABLE', num: '9', icon: 'f(x)', name: 'Table', tag: 'TABLE' },
    { id: 'EQUATION', num: 'A', icon: 'ax²=0', name: 'Equation', tag: 'EQUA' },
    { id: 'INEQ', num: 'B', icon: 'ax²>0', name: 'Inequality', tag: 'INEQ' },
    { id: 'RATIO', num: 'C', icon: 'A:B', name: 'Ratio', tag: 'RATIO' }
  ];

  const state = {
    mode: 'COMP',
    expr: '',
    cursor: 0,
    shift: false,
    alpha: false,
    stoPending: false,
    soundEnabled: false,
    overlay: null, // null | { type, data }

    // Settings (SETUP)
    settings: {
      ioFormat: 'MathIO', // MathIO | MathDecO | LineDecO
      angleUnit: 'Deg',   // Deg | Rad | Gra
      numberFormat: 'Norm1', // Norm1 | Norm2 | Fix | Sci
      numberDigits: 3,
      fractionFormat: 'd/c', // d/c | ab/c
      complexFormat: 'a+bi', // a+bi | r∠θ
      statFreq: true,
      digitSeparator: false,
      decimalMark: 'Dot' // Dot | Comma
    },

    // Variables & Memory
    vars: { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, M: 0, x: 0, y: 0, Ans: 0, PreAns: 0 },
    ansExact: null,
    preAnsExact: null,
    lastResult: {
      raw: 0,
      exact: null,
      isError: false,
      displayMode: 'EXACT', // EXACT | DEC | DMS | FACT | POL | REC | MAT | VCT | CMPLX
      engShift: null,
      forceComplexFmt: null
    },

    // Replay History
    history: [],
    historyIdx: -1,

    // Mode-specific states
    baseN: { base: 'DEC', lastVal: 0 },

    matrix: {
      view: 'CALC', // CALC | EDIT
      activeMat: 'MatA',
      store: {
        MatA: [[1, 2], [3, 4]],
        MatB: [[5, 6], [7, 8]],
        MatC: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
        MatD: [[2, 0], [0, 2]],
        MatAns: [[1, 0], [0, 1]]
      }
    },

    vector: {
      view: 'CALC', // CALC | EDIT
      activeVct: 'VctA',
      store: {
        VctA: [1, 2, 3],
        VctB: [4, -1, 2],
        VctC: [1, 0],
        VctD: [0, 1],
        VctAns: [0, 0, 0]
      }
    },

    stat: {
      regType: 'LINEAR', // 1-VAR | LINEAR | QUAD | LOG | EXP_E | EXP_AB | POWER | INVERSE
      tab: 'DATA', // DATA | CALC
      rows: [
        { x: 1, y: 2.1, freq: 1 },
        { x: 2, y: 3.9, freq: 1 },
        { x: 3, y: 6.2, freq: 1 },
        { x: 4, y: 8.1, freq: 1 },
        { x: 5, y: 9.8, freq: 1 }
      ],
      predInput: '6',
      predMode: 'yHat' // yHat | xHat
    },

    dist: {
      type: 'NORMAL_CD',
      params: { x: 1.96, lower: -1, upper: 1, sigma: 1, mu: 0, area: 0.95, N: 10, p: 0.5, lambda: 3 },
      result: null
    },

    sheet: {
      cells: {
        A1: '10', B1: '2', C1: '=A1*B1',
        A2: '15', B2: '3', C2: '=A2*B2',
        A3: '20', B3: '4', C3: '=A3*B3',
        A4: '=SUM(A1:A3)', B4: '=MEAN(B1:B3)', C4: '=SUM(C1:C3)'
      },
      selected: 'A1',
      visibleRowStart: 1
    },

    table: {
      fx: 'x^2 - 2x - 3',
      gx: 'x + 1',
      start: -3,
      end: 5,
      step: 1,
      rows: []
    },

    equation: {
      kind: 'POLY', // SIMUL | POLY
      simulN: 2,
      simulA: [[2, 1, 0, 0], [1, -1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]],
      simulB: [5, 1, 0, 0],
      polyDeg: 2,
      polyCoeffs: [1, -5, 6, 0, 0], // leading first in UI slice
      result: null
    },

    ineq: {
      deg: 2,
      op: '>=',
      coeffs: [1, 0, -4, 0, 0],
      result: null
    },

    ratio: {
      mode: 'LEFT', // LEFT: A:B = X:D | RIGHT: A:B = C:X
      a: 2,
      b: 5,
      cOrD: 15,
      result: 6
    }
  };

  // =========================================================================
  // DOM REFERENCES & SOUND
  // =========================================================================
  const dom = {
    exprInput: document.getElementById('expr-input'),
    exprSubinfo: document.getElementById('expr-subinfo'),
    exprResult: document.getElementById('expr-result'),
    exprResultBadge: document.getElementById('expr-result-badge'),
    viewExpr: document.getElementById('view-expr'),
    viewWorkspace: document.getElementById('view-workspace'),
    viewOverlay: document.getElementById('view-overlay'),
    keypadFn: document.getElementById('keypad-fn'),
    keypadMain: document.getElementById('keypad-main'),
    indShift: document.getElementById('ind-shift'),
    indAlpha: document.getElementById('ind-alpha'),
    indM: document.getElementById('ind-m'),
    indSto: document.getElementById('ind-sto'),
    indAngle: document.getElementById('ind-angle'),
    indNumFmt: document.getElementById('ind-numfmt'),
    indCmplx: document.getElementById('ind-cmplx'),
    indBase: document.getElementById('ind-base'),
    lcdModeTag: document.getElementById('lcd-mode-tag'),
    topModeLabel: document.getElementById('top-mode-label'),
    topAngleLabel: document.getElementById('top-angle-label'),
    historyList: document.getElementById('history-list'),
    plotContainer: document.getElementById('plot-container'),
    registersGrid: document.getElementById('registers-grid'),
    libSearch: document.getElementById('lib-search'),
    libFilter: document.getElementById('lib-filter'),
    libList: document.getElementById('lib-list')
  };

  let audioCtx = null;
  function playClick() {
    if (!state.soundEnabled) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(140, audioCtx.currentTime + 0.025);
      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.025);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.03);
    } catch { /* ignore audio block */ }
  }

  // =========================================================================
  // KEYPAD RENDERING
  // =========================================================================
  function buildKeypad() {
    const renderKeySlot = (k) => {
      const slot = document.createElement('div');
      slot.className = 'key-slot';

      const legends = document.createElement('div');
      legends.className = 'key-legends';
      legends.innerHTML = `
        <span class="legend-shift">${k.shift || ''}</span>
        <span class="legend-alpha">${k.alpha || ''}</span>
        ${k.hexLabel ? `<span class="legend-hex">${k.hexLabel}</span>` : ''}
      `;

      const btn = document.createElement('button');
      btn.className = 'key';
      btn.dataset.key = k.id;
      btn.dataset.variant = k.variant;
      btn.innerHTML = `<span class="key-main">${k.main}</span>`;
      btn.addEventListener('click', () => handleKeyPress(k.id, btn));

      slot.appendChild(legends);
      slot.appendChild(btn);
      return slot;
    };

    dom.keypadFn.innerHTML = '';
    UI.FUNCTION_KEYS.forEach((k) => dom.keypadFn.appendChild(renderKeySlot(k)));

    dom.keypadMain.innerHTML = '';
    UI.MAIN_KEYS.forEach((k) => dom.keypadMain.appendChild(renderKeySlot(k)));

    document.querySelectorAll('[data-key="shift"], [data-key="alpha"], [data-key="menu"], [data-key="on"], .dpad-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleKeyPress(btn.dataset.key, btn));
    });
  }

  // =========================================================================
  // EXPRESSION EDITING HELPERS
  // =========================================================================
  function insertText(text, cursorBackOffset = 0) {
    const before = state.expr.slice(0, state.cursor);
    const after = state.expr.slice(state.cursor);
    state.expr = before + text + after;
    state.cursor = before.length + text.length - cursorBackOffset;
  }

  const MULTI_TOKENS = [
    'integrate(', 'deriv(', 'sum(', 'prod(', 'logab(', 'nroot(',
    'sqrt(', 'cbrt(', 'asin(', 'acos(', 'atan(', 'asinh(', 'acosh(', 'atanh(',
    'sinh(', 'cosh(', 'tanh(', 'sin(', 'cos(', 'tan(', 'log(', 'ln(', 'abs(',
    'Pol(', 'Rec(', 'Arg(', 'Conjg(', 'ReP(', 'ImP(', 'Det(', 'Trn(', 'Ref(', 'Rref(',
    'Identity(', 'Angle(', 'UnitV(', 'RanInt#(', 'Ran#', 'PreAns', 'Ans',
    'MatAns', 'MatA', 'MatB', 'MatC', 'MatD', 'VctAns', 'VctA', 'VctB', 'VctC', 'VctD',
    '×10^('
  ];

  function deleteBack() {
    if (state.cursor === 0) return;
    const before = state.expr.slice(0, state.cursor);
    for (const tok of MULTI_TOKENS) {
      if (before.endsWith(tok)) {
        state.expr = before.slice(0, before.length - tok.length) + state.expr.slice(state.cursor);
        state.cursor -= tok.length;
        return;
      }
    }
    state.expr = before.slice(0, -1) + state.expr.slice(state.cursor);
    state.cursor -= 1;
  }

  function moveCursorLeft() {
    if (state.cursor <= 0) return;
    const before = state.expr.slice(0, state.cursor);
    for (const tok of MULTI_TOKENS) {
      if (before.endsWith(tok)) {
        state.cursor -= tok.length;
        return;
      }
    }
    state.cursor -= 1;
  }

  function moveCursorRight() {
    if (state.cursor >= state.expr.length) return;
    const after = state.expr.slice(state.cursor);
    for (const tok of MULTI_TOKENS) {
      if (after.startsWith(tok)) {
        state.cursor += tok.length;
        return;
      }
    }
    state.cursor += 1;
  }

  function clearModifiers() {
    state.shift = false;
    state.alpha = false;
    updateIndicators();
  }

  // =========================================================================
  // STATUS BAR & INDICATOR SYNC
  // =========================================================================
  function updateIndicators() {
    document.body.classList.toggle('shift-active', state.shift);
    document.body.classList.toggle('alpha-active', state.alpha);
    document.body.classList.toggle('basen-hex', state.mode === 'BASE-N' && state.baseN.base === 'HEX');

    document.getElementById('key-shift').classList.toggle('active', state.shift);
    document.getElementById('key-alpha').classList.toggle('active', state.alpha);

    dom.indShift.classList.toggle('active', state.shift);
    dom.indAlpha.classList.toggle('active', state.alpha);
    dom.indM.classList.toggle('active', Math.abs(state.vars.M || 0) > 1e-14);
    dom.indSto.classList.toggle('active', state.stoPending);

    const angMap = { Deg: 'D', Rad: 'R', Gra: 'G' };
    dom.indAngle.textContent = angMap[state.settings.angleUnit];
    dom.topAngleLabel.textContent = state.settings.angleUnit.toUpperCase();

    dom.indNumFmt.textContent = state.settings.numberFormat === 'Fix'
      ? `FIX${state.settings.numberDigits}`
      : state.settings.numberFormat === 'Sci'
        ? `SCI${state.settings.numberDigits}`
        : state.settings.numberFormat.toUpperCase();
    dom.indNumFmt.classList.toggle('active', state.settings.numberFormat !== 'Norm1');

    dom.indCmplx.classList.toggle('active', state.mode === 'CMPLX');
    dom.indBase.textContent = state.baseN.base;
    dom.indBase.classList.toggle('active', state.mode === 'BASE-N');

    const modeObj = MODES.find((m) => m.id === state.mode) || MODES[0];
    dom.lcdModeTag.textContent = modeObj.tag;
    dom.topModeLabel.textContent = `${modeObj.num}: ${modeObj.name}`;
  }

  // =========================================================================
  // KEYPAD DISPATCHER
  // =========================================================================
  function handleKeyPress(keyId, btnEl) {
    playClick();
    if (btnEl) {
      btnEl.classList.add('pressed');
      setTimeout(() => btnEl.classList.remove('pressed'), 110);
    }

    // Modifier keys
    if (keyId === 'shift') {
      state.shift = !state.shift;
      if (state.shift) state.alpha = false;
      updateIndicators();
      return;
    }
    if (keyId === 'alpha') {
      state.alpha = !state.alpha;
      if (state.alpha) state.shift = false;
      updateIndicators();
      return;
    }

    // ON / AC
    if (keyId === 'on') {
      state.overlay = null;
      state.stoPending = false;
      clearModifiers();
      state.expr = '';
      state.cursor = 0;
      renderAll();
      return;
    }

    // MENU / SETUP
    if (keyId === 'menu') {
      if (state.shift) {
        clearModifiers();
        openOverlay('SETUP');
      } else {
        openOverlay('MENU');
      }
      return;
    }

    // If an overlay is open, allow number/letter quick select or Escape
    if (state.overlay) {
      if (keyId === 'ac') {
        state.overlay = null;
        clearModifiers();
        renderAll();
        return;
      }
      if (state.overlay.type === 'MENU') {
        const keyMap = { k1: '1', k2: '2', k3: '3', k4: '4', k5: '5', k6: '6', k7: '7', k8: '8', k9: '9', neg: 'A', dms: 'B', hyp: 'C' };
        if (keyMap[keyId]) {
          const found = MODES.find((m) => m.num === keyMap[keyId]);
          if (found) { switchMode(found.id); return; }
        }
      }
    }

    // If in a workspace mode (non-expression screen), route AC or OPTN cleanly
    const isExprMode = state.mode === 'COMP' || state.mode === 'CMPLX' || state.mode === 'BASE-N'
      || (state.mode === 'MATRIX' && state.matrix.view === 'CALC')
      || (state.mode === 'VECTOR' && state.vector.view === 'CALC');

    if (keyId === 'optn') {
      clearModifiers();
      openOverlay('OPTN');
      return;
    }

    if (!isExprMode) {
      // Allow MENU/OPTN/AC in workspace modes
      if (keyId === 'ac') {
        if (state.mode === 'MATRIX') state.matrix.view = 'CALC';
        else if (state.mode === 'VECTOR') state.vector.view = 'CALC';
        renderAll();
      }
      return;
    }

    // Handle STO / RECALL pending variable selection
    const alphaVarKeys = { neg: 'A', dms: 'B', hyp: 'C', sin: 'D', cos: 'E', tan: 'F', rparen: 'x', sd: 'y', mplus: 'M' };
    if (state.stoPending && alphaVarKeys[keyId]) {
      const varName = alphaVarKeys[keyId];
      state.stoPending = false;
      clearModifiers();
      storeIntoVariable(varName);
      return;
    }

    const isShift = state.shift;
    const isAlpha = state.alpha;
    clearModifiers();

    // BASE-N HEX direct A-F keys
    if (state.mode === 'BASE-N' && state.baseN.base === 'HEX' && !isShift && !isAlpha && alphaVarKeys[keyId] && 'ABCDEF'.includes(alphaVarKeys[keyId])) {
      insertText(alphaVarKeys[keyId]);
      renderExpressionScreen();
      return;
    }

    // ALPHA variable insertion
    if (isAlpha) {
      if (alphaVarKeys[keyId]) {
        insertText(alphaVarKeys[keyId]);
        renderExpressionScreen();
        return;
      }
      if (keyId === 'calc') { insertText('='); renderExpressionScreen(); return; }
      if (keyId === 'eng') { insertText('i'); renderExpressionScreen(); return; }
      if (keyId === 'exp10') { insertText('e'); renderExpressionScreen(); return; }
      if (keyId === 'abs_key') { insertText('prod(,1,5)', 5); renderExpressionScreen(); return; }
      if (keyId === 'dot') { insertText('RanInt#(1,10)', 0); renderExpressionScreen(); return; }
    }

    // D-pad & Replay
    if (keyId === 'left') {
      moveCursorLeft();
      renderExpressionScreen();
      return;
    }
    if (keyId === 'right') {
      moveCursorRight();
      renderExpressionScreen();
      return;
    }
    if (keyId === 'up') {
      if (state.history.length > 0) {
        state.historyIdx = Math.min(state.history.length - 1, state.historyIdx + 1);
        const item = state.history[state.historyIdx];
        state.expr = item.expr;
        state.cursor = state.expr.length;
        renderExpressionScreen();
      }
      return;
    }
    if (keyId === 'down') {
      if (state.historyIdx > 0) {
        state.historyIdx--;
        const item = state.history[state.historyIdx];
        state.expr = item.expr;
        state.cursor = state.expr.length;
      } else {
        state.historyIdx = -1;
        state.expr = '';
        state.cursor = 0;
      }
      renderExpressionScreen();
      return;
    }

    // Main Key Actions
    switch (keyId) {
      case 'ac':
        state.expr = '';
        state.cursor = 0;
        state.lastResult = { raw: 0, exact: null, isError: false, displayMode: 'EXACT', engShift: null, forceComplexFmt: null };
        renderExpressionScreen();
        return;

      case 'del':
        deleteBack();
        renderExpressionScreen();
        return;

      case 'eq':
        evaluateCurrent(isShift ? 'APPROX' : 'AUTO');
        return;

      case 'sd':
        toggleSD();
        return;

      case 'eng':
        shiftEngineering(isShift ? -1 : 1);
        return;

      case 'sto':
        if (isShift) {
          openOverlay('RECALL');
        } else {
          state.stoPending = true;
          updateIndicators();
        }
        return;

      case 'calc':
        if (isShift) openOverlay('SOLVE');
        else openOverlay('CALC');
        return;

      case 'hyp':
        if (isShift) { insertText('log(', 0); }
        else { openOverlay('HYP'); return; }
        break;

      case 'k7':
        if (isShift) { openOverlay('CONST'); return; }
        insertText('7');
        break;

      case 'k8':
        if (isShift) { openOverlay('CONV'); return; }
        insertText('8');
        break;

      case 'k9':
        if (isShift) { openOverlay('RESET'); return; }
        insertText('9');
        break;

      case 'k1':
        if (isShift) { switchMode('STAT'); return; }
        insertText('1');
        break;

      case 'k2':
        if (isShift) { switchMode('CMPLX'); return; }
        insertText('2');
        break;

      case 'k3':
        if (isShift) { switchMode('BASE-N'); return; }
        insertText('3');
        break;

      case 'k4': insertText('4'); break;
      case 'k5': insertText('5'); break;
      case 'k6': insertText('6'); break;
      case 'k0':
        if (isShift) insertText('Rnd(', 0);
        else insertText('0');
        break;
      case 'dot':
        if (isShift) insertText('Ran#', 0);
        else insertText('.');
        break;

      case 'add':
        if (isShift) insertText('Pol(,)', 2);
        else insertText('+');
        break;
      case 'sub':
        if (isShift) insertText('Rec(,)', 2);
        else insertText('-');
        break;
      case 'mul':
        if (isShift) insertText('P');
        else insertText('×');
        break;
      case 'div':
        if (isShift) insertText('C');
        else insertText('÷');
        break;

      case 'exp10':
        if (isShift) insertText('π');
        else insertText('×10^(', 1);
        break;

      case 'ans':
        if (isShift) insertText('PreAns');
        else insertText('Ans');
        break;

      case 'xvar': insertText('x'); break;
      case 'integ':
        if (isShift) insertText('deriv(,0)', 3);
        else insertText('integrate(,0,1)', 5);
        break;
      case 'inv':
        if (isShift) insertText('!');
        else insertText('^(-1)');
        break;
      case 'abs_key':
        if (isShift) insertText('sum(,1,5)', 5);
        else insertText('Abs(', 0);
        break;
      case 'frac':
        if (isShift) insertText('()+()/()', 7);
        else insertText('()/()', 4);
        break;
      case 'sqrt':
        if (isShift) insertText('cbrt()', 1);
        else insertText('sqrt()', 1);
        break;
      case 'sq':
        if (isShift) insertText('^3');
        else insertText('^2');
        break;
      case 'pow':
        if (isShift) insertText('nroot(,)', 2);
        else insertText('^()', 1);
        break;
      case 'logab':
        if (isShift) insertText('10^()', 1);
        else insertText('logab(,)', 2);
        break;
      case 'ln':
        if (isShift) insertText('e^()', 1);
        else insertText('ln()', 1);
        break;
      case 'neg':
        if (isShift) insertText('∠');
        else insertText('-');
        break;
      case 'dms':
        if (isShift) {
          applyPrimeFactor();
          return;
        }
        insertDmsSymbol();
        break;
      case 'sin':
        insertText(isShift ? 'sin⁻¹()' : 'sin()', 1);
        break;
      case 'cos':
        insertText(isShift ? 'cos⁻¹()' : 'cos()', 1);
        break;
      case 'tan':
        insertText(isShift ? 'tan⁻¹()' : 'tan()', 1);
        break;
      case 'lparen':
        if (isShift) insertText('%');
        else insertText('(');
        break;
      case 'rparen':
        if (isShift) insertText(',');
        else insertText(')');
        break;
      case 'mplus':
        memoryPlus(isShift ? -1 : 1);
        return;
    }

    renderExpressionScreen();
  }

  function insertDmsSymbol() {
    const before = state.expr.slice(0, state.cursor);
    if (before.includes('°') && !before.includes('′')) insertText('′');
    else if (before.includes('′') && !before.includes('″')) insertText('″');
    else insertText('°');
  }

  // =========================================================================
  // EVALUATION, S<=>D, ENG, FACT, MEMORY
  // =========================================================================
  function buildEvalContext() {
    return {
      mode: state.mode,
      angleUnit: state.settings.angleUnit,
      vars: state.vars,
      ansExact: state.ansExact,
      preAnsExact: state.preAnsExact,
      matrices: state.matrix.store,
      vectors: state.vector.store
    };
  }

  function evaluateCurrent(forceMode = 'AUTO') {
    const expr = state.expr.trim();
    if (!expr) return;

    try {
      if (state.mode === 'BASE-N') {
        const val = BaseNEngine.evaluate(expr, state.baseN.base, state.baseN.lastVal);
        state.baseN.lastVal = val;
        state.vars.PreAns = state.vars.Ans;
        state.vars.Ans = val;
        state.lastResult = { raw: val, exact: null, isError: false, displayMode: 'BASE', engShift: null };
        pushHistory(expr, BaseNEngine.format(val, state.baseN.base));
        renderExpressionScreen();
        renderRegisters();
        return;
      }

      const ctx = buildEvalContext();
      const res = parser.evaluateExpression(expr, ctx);

      state.vars.PreAns = state.vars.Ans;
      state.preAnsExact = state.ansExact;

      if (Array.isArray(res.value)) {
        if (Array.isArray(res.value[0])) {
          state.matrix.store.MatAns = res.value;
          state.lastResult = { raw: res.value, exact: null, isError: false, displayMode: 'MAT', engShift: null };
          pushHistory(expr, `[${res.value.length}×${res.value[0].length} Matrix]`);
        } else {
          state.vector.store.VctAns = res.value;
          state.lastResult = { raw: res.value, exact: null, isError: false, displayMode: 'VCT', engShift: null };
          pushHistory(expr, `[${res.value.map((n) => Number(n.toPrecision(6))).join(', ')}]`);
        }
        renderExpressionScreen();
        renderRegisters();
        return;
      }

      if (res.value && (res.value.type === 'POL' || res.value.type === 'REC')) {
        state.lastResult = { raw: res.value, exact: null, isError: false, displayMode: res.value.type, engShift: null };
        const txt = res.value.type === 'POL'
          ? `r=${formatDecimal(res.value.r, state.settings)}, θ=${formatDecimal(res.value.theta, state.settings)}`
          : `x=${formatDecimal(res.value.x, state.settings)}, y=${formatDecimal(res.value.y, state.settings)}`;
        pushHistory(expr, txt);
        renderExpressionScreen();
        renderRegisters();
        return;
      }

      if (res.value instanceof Complex) {
        state.vars.Ans = res.value;
        state.ansExact = null;
        state.lastResult = {
          raw: res.value,
          exact: null,
          isError: false,
          displayMode: 'CMPLX',
          engShift: null,
          forceComplexFmt: null
        };
        pushHistory(expr, res.value.format(state.settings));
        renderExpressionScreen();
        renderRegisters();
        return;
      }

      // Real number
      state.vars.Ans = res.value;
      state.ansExact = res.exact;

      const preferApprox = forceMode === 'APPROX' || state.settings.ioFormat !== 'MathIO';
      const displayMode = (!preferApprox && res.exact && !res.exact.isPureRational()) || (!preferApprox && res.exact && res.exact.asFraction() && !res.exact.asFraction().isInteger())
        ? 'EXACT'
        : 'DEC';

      state.lastResult = {
        raw: res.value,
        exact: res.exact,
        isError: false,
        displayMode,
        engShift: null
      };

      const histText = res.exact
        ? `${res.exact.formatText(state.settings.fractionFormat)} (${formatDecimal(res.value, state.settings)})`
        : formatDecimal(res.value, state.settings);
      pushHistory(expr, histText);
      renderExpressionScreen();
      renderRegisters();

      // Auto-sync graph if expression has x
      if (/\bx\b/i.test(expr) && state.mode === 'COMP') {
        plotCurrentCompExpression(expr);
      }
    } catch (err) {
      state.lastResult = { raw: err.message || 'Syntax ERROR', exact: null, isError: true, displayMode: 'ERROR', engShift: null };
      renderExpressionScreen();
    }
  }

  function toggleSD() {
    const lr = state.lastResult;
    if (lr.isError) return;
    if (lr.displayMode === 'CMPLX' && lr.raw instanceof Complex) {
      const cur = lr.forceComplexFmt || state.settings.complexFormat;
      lr.forceComplexFmt = cur === 'a+bi' ? 'r∠θ' : 'a+bi';
      renderExpressionScreen();
      return;
    }
    if (typeof lr.raw !== 'number') return;

    if (lr.displayMode === 'EXACT') {
      lr.displayMode = 'DEC';
      lr.engShift = null;
    } else if (lr.displayMode === 'DEC') {
      if (lr.exact) {
        lr.displayMode = 'EXACT';
      } else {
        const f = Fraction.fromNumber(lr.raw, 100000, 1e-11);
        if (f && !f.isInteger()) {
          lr.exact = rational.ExactValue.fromFraction(f);
          lr.displayMode = 'EXACT';
        }
      }
    } else {
      lr.displayMode = lr.exact ? 'EXACT' : 'DEC';
    }
    renderExpressionScreen();
  }

  function shiftEngineering(dir) {
    const lr = state.lastResult;
    if (lr.isError || typeof lr.raw !== 'number' || lr.raw === 0) return;
    lr.displayMode = 'DEC';
    lr.engShift = lr.engShift === null ? 0 : lr.engShift + dir;
    renderExpressionScreen();
  }

  function applyPrimeFactor() {
    const lr = state.lastResult;
    if (lr.isError || typeof lr.raw !== 'number') return;
    try {
      const pf = primeFactorize(lr.raw);
      lr.displayMode = 'FACT';
      lr.factText = formatPrimeFactors(pf);
      renderExpressionScreen();
    } catch {
      // ignore if non-integer
    }
  }

  function storeIntoVariable(varName) {
    if (state.expr.trim()) evaluateCurrent('AUTO');
    if (state.lastResult.isError) return;
    const val = state.lastResult.raw;
    if (typeof val === 'number' || val instanceof Complex) {
      state.vars[varName] = val;
      dom.exprSubinfo.textContent = `Ans → ${varName}`;
      updateIndicators();
      renderRegisters();
    }
  }

  function memoryPlus(sign) {
    if (state.expr.trim()) evaluateCurrent('AUTO');
    if (state.lastResult.isError || typeof state.lastResult.raw !== 'number') return;
    state.vars.M = (Number(state.vars.M) || 0) + sign * state.lastResult.raw;
    dom.exprSubinfo.textContent = sign > 0 ? `M + Ans → M` : `M − Ans → M`;
    updateIndicators();
    renderRegisters();
  }

  // =========================================================================
  // RENDERING: EXPRESSION SCREEN
  // =========================================================================
  function renderExpressionScreen() {
    const isExprMode = state.mode === 'COMP' || state.mode === 'CMPLX' || state.mode === 'BASE-N'
      || (state.mode === 'MATRIX' && state.matrix.view === 'CALC')
      || (state.mode === 'VECTOR' && state.vector.view === 'CALC');

    dom.viewExpr.classList.toggle('active', isExprMode);
    dom.viewWorkspace.classList.toggle('active', !isExprMode);
    updateIndicators();
    if (!isExprMode) return;

    dom.exprInput.innerHTML = UI.renderExpressionWithCursor(state.expr, state.cursor);

    const lr = state.lastResult;
    dom.exprResult.classList.toggle('is-error', !!lr.isError);

    if (lr.isError) {
      dom.exprResultBadge.textContent = 'ERR';
      dom.exprResult.textContent = lr.raw;
      return;
    }

    if (state.mode === 'BASE-N') {
      const v = state.baseN.lastVal;
      dom.exprResultBadge.textContent = state.baseN.base;
      dom.exprResult.textContent = BaseNEngine.format(v, state.baseN.base);
      dom.exprSubinfo.textContent = `DEC:${v} | HEX:${BaseNEngine.format(v, 'HEX')} | OCT:${BaseNEngine.format(v, 'OCT')}`;
      return;
    }

    dom.exprSubinfo.textContent = '';

    if (lr.displayMode === 'MAT') {
      dom.exprResultBadge.textContent = 'MatAns';
      dom.exprResult.innerHTML = UI.formatMatrixHtml(lr.raw, (n) => formatDecimal(n, state.settings));
      return;
    }
    if (lr.displayMode === 'VCT') {
      dom.exprResultBadge.textContent = 'VctAns';
      dom.exprResult.innerHTML = UI.formatVectorHtml(lr.raw, (n) => formatDecimal(n, state.settings));
      return;
    }
    if (lr.displayMode === 'POL') {
      dom.exprResultBadge.textContent = 'Pol';
      dom.exprResult.textContent = `r=${formatDecimal(lr.raw.r, state.settings)}, θ=${formatDecimal(lr.raw.theta, state.settings)}`;
      return;
    }
    if (lr.displayMode === 'REC') {
      dom.exprResultBadge.textContent = 'Rec';
      dom.exprResult.textContent = `x=${formatDecimal(lr.raw.x, state.settings)}, y=${formatDecimal(lr.raw.y, state.settings)}`;
      return;
    }
    if (lr.displayMode === 'CMPLX' && lr.raw instanceof Complex) {
      const fmt = lr.forceComplexFmt || state.settings.complexFormat;
      dom.exprResultBadge.textContent = fmt;
      dom.exprResult.textContent = lr.raw.format(state.settings, fmt);
      return;
    }
    if (lr.displayMode === 'FACT') {
      dom.exprResultBadge.textContent = 'FACT';
      dom.exprResult.textContent = lr.factText;
      return;
    }
    if (lr.displayMode === 'EXACT' && lr.exact) {
      dom.exprResultBadge.textContent = 'EXACT (S⇔D)';
      dom.exprResult.innerHTML = lr.exact.formatHtml(state.settings.fractionFormat);
      return;
    }
    dom.exprResultBadge.textContent = lr.engShift !== null ? 'ENG' : 'DEC';
    dom.exprResult.textContent = formatDecimal(lr.raw, state.settings, lr.engShift);
  }

  // =========================================================================
  // MODE SWITCHING & WORKSPACE RENDERERS
  // =========================================================================
  function switchMode(newMode) {
    state.mode = newMode;
    state.overlay = null;
    state.expr = '';
    state.cursor = 0;
    state.lastResult = { raw: 0, exact: null, isError: false, displayMode: 'DEC', engShift: null };
    if (newMode === 'MATRIX') state.matrix.view = 'EDIT';
    if (newMode === 'VECTOR') state.vector.view = 'EDIT';
    renderAll();
  }

  function renderAll() {
    updateIndicators();
    renderOverlay();
    renderExpressionScreen();
    renderWorkspace();
    renderRegisters();
  }

  function renderWorkspace() {
    const m = state.mode;
    if (m === 'COMP' || m === 'CMPLX' || m === 'BASE-N') return;
    if (m === 'MATRIX' && state.matrix.view === 'CALC') return;
    if (m === 'VECTOR' && state.vector.view === 'CALC') return;

    const ws = dom.viewWorkspace;
    if (m === 'MATRIX') renderMatrixEditor(ws);
    else if (m === 'VECTOR') renderVectorEditor(ws);
    else if (m === 'STAT') renderStatWorkspace(ws);
    else if (m === 'DIST') renderDistWorkspace(ws);
    else if (m === 'SPREADSHEET') renderSpreadsheetWorkspace(ws);
    else if (m === 'TABLE') renderTableWorkspace(ws);
    else if (m === 'EQUATION') renderEquationWorkspace(ws);
    else if (m === 'INEQ') renderIneqWorkspace(ws);
    else if (m === 'RATIO') renderRatioWorkspace(ws);
  }

  // --- Mode 4: Matrix Editor ---
  function renderMatrixEditor(ws) {
    const key = state.matrix.activeMat;
    const mat = state.matrix.store[key];
    const rows = mat.length, cols = mat[0].length;
    ws.innerHTML = `
      <div class="ws-title">
        <span>Matrix Editor: ${key} (${rows}×${cols})</span>
        <div class="ws-row">
          <select id="mat-select" class="ws-select">
            ${['MatA', 'MatB', 'MatC', 'MatD'].map((k) => `<option value="${k}" ${k === key ? 'selected' : ''}>${k}</option>`).join('')}
          </select>
          <select id="mat-rows" class="ws-select">${[1, 2, 3, 4].map((n) => `<option value="${n}" ${n === rows ? 'selected' : ''}>${n}R</option>`).join('')}</select>
          <select id="mat-cols" class="ws-select">${[1, 2, 3, 4].map((n) => `<option value="${n}" ${n === cols ? 'selected' : ''}>${n}C</option>`).join('')}</select>
          <button id="mat-calc-btn" class="ws-btn">Calc (AC)</button>
        </div>
      </div>
      <table class="ws-table">
        ${mat.map((r, i) => `<tr>${r.map((v, j) => `<td><input type="number" step="any" data-r="${i}" data-c="${j}" value="${v}"/></td>`).join('')}</tr>`).join('')}
      </table>
      <div class="ws-row" style="margin-top:6px;">
        <button class="ws-btn secondary" id="mat-quick-det">Det(${key})</button>
        <button class="ws-btn secondary" id="mat-quick-inv">${key}⁻¹</button>
        <button class="ws-btn secondary" id="mat-quick-trn">Trn(${key})</button>
        <button class="ws-btn secondary" id="mat-quick-rref">Rref(${key})</button>
      </div>
    `;
    ws.querySelector('#mat-select').onchange = (e) => { state.matrix.activeMat = e.target.value; renderMatrixEditor(ws); };
    const resize = () => {
      const nr = Number(ws.querySelector('#mat-rows').value);
      const nc = Number(ws.querySelector('#mat-cols').value);
      const next = MatrixEngine.create(nr, nc, 0);
      for (let i = 0; i < Math.min(nr, rows); i++) {
        for (let j = 0; j < Math.min(nc, cols); j++) next[i][j] = mat[i][j];
      }
      state.matrix.store[key] = next;
      renderMatrixEditor(ws);
    };
    ws.querySelector('#mat-rows').onchange = resize;
    ws.querySelector('#mat-cols').onchange = resize;
    ws.querySelectorAll('input').forEach((inp) => {
      inp.onchange = () => {
        mat[Number(inp.dataset.r)][Number(inp.dataset.c)] = Number(inp.value) || 0;
        renderRegisters();
      };
    });
    ws.querySelector('#mat-calc-btn').onclick = () => { state.matrix.view = 'CALC'; renderAll(); };
    const runMatOp = (expr) => { state.matrix.view = 'CALC'; state.expr = expr; state.cursor = expr.length; evaluateCurrent(); };
    ws.querySelector('#mat-quick-det').onclick = () => runMatOp(`Det(${key})`);
    ws.querySelector('#mat-quick-inv').onclick = () => runMatOp(`${key}^(-1)`);
    ws.querySelector('#mat-quick-trn').onclick = () => runMatOp(`Trn(${key})`);
    ws.querySelector('#mat-quick-rref').onclick = () => runMatOp(`Rref(${key})`);
  }

  // --- Mode 5: Vector Editor ---
  function renderVectorEditor(ws) {
    const key = state.vector.activeVct;
    const vct = state.vector.store[key];
    ws.innerHTML = `
      <div class="ws-title">
        <span>Vector Editor: ${key} (${vct.length}D)</span>
        <div class="ws-row">
          <select id="vct-select" class="ws-select">
            ${['VctA', 'VctB', 'VctC', 'VctD'].map((k) => `<option value="${k}" ${k === key ? 'selected' : ''}>${k}</option>`).join('')}
          </select>
          <select id="vct-dim" class="ws-select">
            <option value="2" ${vct.length === 2 ? 'selected' : ''}>2D</option>
            <option value="3" ${vct.length === 3 ? 'selected' : ''}>3D</option>
          </select>
          <button id="vct-calc-btn" class="ws-btn">Calc (AC)</button>
        </div>
      </div>
      <table class="ws-table">
        <tr><th>i (x)</th><th>j (y)</th>${vct.length === 3 ? '<th>k (z)</th>' : ''}</tr>
        <tr>${vct.map((v, i) => `<td><input type="number" step="any" data-i="${i}" value="${v}"/></td>`).join('')}</tr>
      </table>
      <div class="ws-row" style="margin-top:6px;">
        <button class="ws-btn secondary" id="vct-q-abs">Abs(${key})</button>
        <button class="ws-btn secondary" id="vct-q-unit">UnitV(${key})</button>
        <button class="ws-btn secondary" id="vct-q-dot">VctA • VctB</button>
        <button class="ws-btn secondary" id="vct-q-cross">VctA × VctB</button>
      </div>
    `;
    ws.querySelector('#vct-select').onchange = (e) => { state.vector.activeVct = e.target.value; renderVectorEditor(ws); };
    ws.querySelector('#vct-dim').onchange = (e) => {
      const dim = Number(e.target.value);
      state.vector.store[key] = dim === 2 ? [vct[0] || 0, vct[1] || 0] : [vct[0] || 0, vct[1] || 0, vct[2] || 0];
      renderVectorEditor(ws);
    };
    ws.querySelectorAll('input').forEach((inp) => {
      inp.onchange = () => { vct[Number(inp.dataset.i)] = Number(inp.value) || 0; renderRegisters(); };
    });
    ws.querySelector('#vct-calc-btn').onclick = () => { state.vector.view = 'CALC'; renderAll(); };
    const runVctOp = (expr) => { state.vector.view = 'CALC'; state.expr = expr; state.cursor = expr.length; evaluateCurrent(); };
    ws.querySelector('#vct-q-abs').onclick = () => runVctOp(`Abs(${key})`);
    ws.querySelector('#vct-q-unit').onclick = () => runVctOp(`UnitV(${key})`);
    ws.querySelector('#vct-q-dot').onclick = () => runVctOp('VctA•VctB');
    ws.querySelector('#vct-q-cross').onclick = () => runVctOp('VctA×VctB');
  }

  // --- Mode 6: Statistics ---
  function renderStatWorkspace(ws) {
    const st = state.stat;
    const is1Var = st.regType === '1-VAR';
    const useFreq = state.settings.statFreq;

    let calcHtml = '';
    if (st.tab === 'CALC') {
      try {
        if (is1Var) {
          const r = StatsEngine.compute1Var(st.rows, useFreq);
          const f = (n) => formatDecimal(n, state.settings);
          calcHtml = `<div class="ws-result-box">
            x̄=${f(r.mean)} | Σx=${f(r.sumX)} | Σx²=${f(r.sumX2)}<br>
            σx=${f(r.popSd)} | sx=${f(r.sampSd)} | n=${r.n}<br>
            min=${f(r.minX)} | Q1=${f(r.q1)} | Med=${f(r.med)} | Q3=${f(r.q3)} | max=${f(r.maxX)}
          </div>`;
        } else {
          const res = StatsEngine.compute2VarAndReg(st.rows, st.regType, useFreq);
          const f = (n) => formatDecimal(n, state.settings);
          const xVal = Number(st.predInput);
          let predOut = '';
          if (Number.isFinite(xVal)) {
            const p = st.predMode === 'yHat' ? res.reg.predictY(xVal) : res.reg.predictX(xVal);
            predOut = `${st.predMode === 'yHat' ? 'ŷ' : 'x̂'}(${xVal}) = <strong>${f(p)}</strong>`;
          }
          calcHtml = `<div class="ws-result-box">
            <strong>${res.reg.formula}</strong><br>
            a=${f(res.reg.a)} | b=${f(res.reg.b)}${res.reg.c !== undefined ? ` | c=${f(res.reg.c)}` : ''}<br>
            r=${f(res.reg.r)} | r²=${f(res.reg.r2)} | x̄=${f(res.meanX)} | ȳ=${f(res.meanY)}
            <div class="ws-row" style="margin-top:5px;">
              <select id="stat-pred-mode" class="ws-select">
                <option value="yHat" ${st.predMode === 'yHat' ? 'selected' : ''}>Predict ŷ from x</option>
                <option value="xHat" ${st.predMode === 'xHat' ? 'selected' : ''}>Predict x̂ from y</option>
              </select>
              <input id="stat-pred-val" class="ws-input" style="width:70px;" value="${st.predInput}" />
              <span>${predOut}</span>
            </div>
          </div>`;
          // Plot scatter + regression curve
          UI.renderPlot(dom.plotContainer, {
            title: `STAT: ${res.reg.formula}`,
            scatter: res.pts,
            series: [{ label: res.reg.formula, color: '#38bdf8', fn: res.reg.predictY }]
          });
        }
      } catch (e) {
        calcHtml = `<div class="ws-result-box">${e.message}</div>`;
      }
    }

    ws.innerHTML = `
      <div class="ws-title">
        <span>Statistics</span>
        <div class="ws-row">
          <select id="stat-type" class="ws-select">
            <option value="1-VAR" ${st.regType === '1-VAR' ? 'selected' : ''}>1-Variable</option>
            <option value="LINEAR" ${st.regType === 'LINEAR' ? 'selected' : ''}>y = a + bx</option>
            <option value="QUAD" ${st.regType === 'QUAD' ? 'selected' : ''}>y = a + bx + cx²</option>
            <option value="LOG" ${st.regType === 'LOG' ? 'selected' : ''}>y = a + b·ln(x)</option>
            <option value="EXP_E" ${st.regType === 'EXP_E' ? 'selected' : ''}>y = a·e^(bx)</option>
            <option value="EXP_AB" ${st.regType === 'EXP_AB' ? 'selected' : ''}>y = a·b^x</option>
            <option value="POWER" ${st.regType === 'POWER' ? 'selected' : ''}>y = a·x^b</option>
            <option value="INVERSE" ${st.regType === 'INVERSE' ? 'selected' : ''}>y = a + b/x</option>
          </select>
          <button id="stat-toggle-tab" class="ws-btn">${st.tab === 'DATA' ? 'Analyze' : 'Edit Data'}</button>
        </div>
      </div>
      ${st.tab === 'DATA' ? `
        <table class="ws-table">
          <tr><th>#</th><th>x</th>${!is1Var ? '<th>y</th>' : ''}${useFreq ? '<th>Freq</th>' : ''}<th></th></tr>
          ${st.rows.map((r, i) => `
            <tr>
              <td>${i + 1}</td>
              <td><input type="number" step="any" data-idx="${i}" data-col="x" value="${r.x}"/></td>
              ${!is1Var ? `<td><input type="number" step="any" data-idx="${i}" data-col="y" value="${r.y ?? 0}"/></td>` : ''}
              ${useFreq ? `<td><input type="number" step="any" data-idx="${i}" data-col="freq" value="${r.freq ?? 1}"/></td>` : ''}
              <td><button class="ws-btn secondary" data-del="${i}">×</button></td>
            </tr>`).join('')}
        </table>
        <div class="ws-row" style="margin-top:5px;">
          <button id="stat-add-row" class="ws-btn secondary">+ Row</button>
          <button id="stat-calc-now" class="ws-btn">Calculate</button>
        </div>
      ` : calcHtml}
    `;

    ws.querySelector('#stat-type').onchange = (e) => { st.regType = e.target.value; renderStatWorkspace(ws); };
    ws.querySelector('#stat-toggle-tab').onclick = () => { st.tab = st.tab === 'DATA' ? 'CALC' : 'DATA'; renderStatWorkspace(ws); };
    if (st.tab === 'DATA') {
      ws.querySelectorAll('input[data-idx]').forEach((inp) => {
        inp.onchange = () => { st.rows[Number(inp.dataset.idx)][inp.dataset.col] = Number(inp.value); };
      });
      ws.querySelectorAll('button[data-del]').forEach((btn) => {
        btn.onclick = () => { if (st.rows.length > 1) { st.rows.splice(Number(btn.dataset.del), 1); renderStatWorkspace(ws); } };
      });
      ws.querySelector('#stat-add-row').onclick = () => { st.rows.push({ x: 0, y: 0, freq: 1 }); renderStatWorkspace(ws); };
      ws.querySelector('#stat-calc-now').onclick = () => { st.tab = 'CALC'; renderStatWorkspace(ws); };
    } else {
      const pm = ws.querySelector('#stat-pred-mode');
      const pv = ws.querySelector('#stat-pred-val');
      if (pm) pm.onchange = () => { st.predMode = pm.value; renderStatWorkspace(ws); };
      if (pv) pv.onchange = () => { st.predInput = pv.value; renderStatWorkspace(ws); };
    }
  }

  // --- Mode 7: Distribution ---
  function renderDistWorkspace(ws) {
    const d = state.dist;
    const p = d.params;
    const fieldsByType = {
      NORMAL_PD: [['x', 'x'], ['sigma', 'σ'], ['mu', 'μ']],
      NORMAL_CD: [['lower', 'Lower'], ['upper', 'Upper'], ['sigma', 'σ'], ['mu', 'μ']],
      INV_NORM: [['area', 'Area'], ['sigma', 'σ'], ['mu', 'μ']],
      BINOMIAL_PD: [['x', 'x'], ['N', 'N'], ['p', 'p']],
      BINOMIAL_CD: [['x', 'x'], ['N', 'N'], ['p', 'p']],
      POISSON_PD: [['x', 'x'], ['lambda', 'λ']],
      POISSON_CD: [['x', 'x'], ['lambda', 'λ']]
    };

    const fields = fieldsByType[d.type];
    ws.innerHTML = `
      <div class="ws-title">
        <span>Distribution</span>
        <select id="dist-type" class="ws-select">
          <option value="NORMAL_PD" ${d.type === 'NORMAL_PD' ? 'selected' : ''}>1: Normal PD</option>
          <option value="NORMAL_CD" ${d.type === 'NORMAL_CD' ? 'selected' : ''}>2: Normal CD</option>
          <option value="INV_NORM" ${d.type === 'INV_NORM' ? 'selected' : ''}>3: Inverse Normal</option>
          <option value="BINOMIAL_PD" ${d.type === 'BINOMIAL_PD' ? 'selected' : ''}>4: Binomial PD</option>
          <option value="BINOMIAL_CD" ${d.type === 'BINOMIAL_CD' ? 'selected' : ''}>5: Binomial CD</option>
          <option value="POISSON_PD" ${d.type === 'POISSON_PD' ? 'selected' : ''}>6: Poisson PD</option>
          <option value="POISSON_CD" ${d.type === 'POISSON_CD' ? 'selected' : ''}>7: Poisson CD</option>
        </select>
      </div>
      <div class="ws-grid" style="grid-template-columns: repeat(2, 1fr);">
        ${fields.map(([k, lbl]) => `
          <label class="ws-row">
            <span style="min-width:44px;font-size:11px;font-weight:700;">${lbl}</span>
            <input type="number" step="any" class="ws-input" style="flex:1;" data-k="${k}" value="${p[k]}"/>
          </label>
        `).join('')}
      </div>
      <div class="ws-row" style="margin-top:6px;">
        <button id="dist-calc" class="ws-btn">Compute</button>
        <div class="ws-result-box" style="margin:0;flex:1;">
          p = <strong>${d.result !== null ? d.result : '—'}</strong>
        </div>
      </div>
    `;

    ws.querySelector('#dist-type').onchange = (e) => { d.type = e.target.value; d.result = null; renderDistWorkspace(ws); };
    ws.querySelectorAll('input[data-k]').forEach((inp) => {
      inp.onchange = () => { p[inp.dataset.k] = Number(inp.value); };
    });
    ws.querySelector('#dist-calc').onclick = () => {
      try {
        let val;
        if (d.type === 'NORMAL_PD') val = DistEngine.normalPD(p.x, p.sigma, p.mu);
        else if (d.type === 'NORMAL_CD') val = DistEngine.normalCD(p.lower, p.upper, p.sigma, p.mu);
        else if (d.type === 'INV_NORM') val = DistEngine.invNormal(p.area, p.sigma, p.mu);
        else if (d.type === 'BINOMIAL_PD') val = DistEngine.binomialPD(p.x, p.N, p.p);
        else if (d.type === 'BINOMIAL_CD') val = DistEngine.binomialCD(p.x, p.N, p.p);
        else if (d.type === 'POISSON_PD') val = DistEngine.poissonPD(p.x, p.lambda);
        else if (d.type === 'POISSON_CD') val = DistEngine.poissonCD(p.x, p.lambda);
        d.result = formatDecimal(val, state.settings);
      } catch (e) {
        d.result = e.message;
      }
      renderDistWorkspace(ws);
    };
  }

  // --- Mode 8: Spreadsheet (A1:E45) ---
  function renderSpreadsheetWorkspace(ws) {
    const sh = state.sheet;
    const evaled = SpreadsheetEngine.evaluateAll(sh.cells, (expr) => parser.evaluateExpression(expr, buildEvalContext()).value);
    const startR = sh.visibleRowStart;
    const rows = Array.from({ length: 6 }, (_, i) => Math.min(45, startR + i));

    ws.innerHTML = `
      <div class="ws-title">
        <span>Spreadsheet (A1:E45)</span>
        <div class="ws-row">
          <button id="sh-up" class="ws-btn secondary">▲</button>
          <button id="sh-dn" class="ws-btn secondary">▼</button>
        </div>
      </div>
      <div class="ws-row" style="margin-bottom:5px;">
        <strong style="font-size:11px;min-width:26px;">${sh.selected}</strong>
        <input id="sh-formula" class="ws-input" style="flex:1;" value="${(sh.cells[sh.selected] || '').replace(/"/g, '&quot;')}" placeholder="Value or =SUM(A1:A3)"/>
        <button id="sh-apply" class="ws-btn">Set</button>
      </div>
      <table class="ws-table">
        <tr><th></th>${SpreadsheetEngine.COLS.map((c) => `<th>${c}</th>`).join('')}</tr>
        ${rows.map((r) => `
          <tr>
            <th>${r}</th>
            ${SpreadsheetEngine.COLS.map((c) => {
              const key = `${c}${r}`;
              const ev = evaled[key];
              const disp = ev ? (ev.ok ? formatDecimal(ev.value, state.settings) : ev.error) : '';
              const selStyle = key === sh.selected ? 'background:rgba(2,132,199,0.22);font-weight:700;' : '';
              return `<td data-cell="${key}" style="cursor:pointer;${selStyle}">${disp}</td>`;
            }).join('')}
          </tr>
        `).join('')}
      </table>
    `;

    ws.querySelector('#sh-up').onclick = () => { sh.visibleRowStart = Math.max(1, sh.visibleRowStart - 4); renderSpreadsheetWorkspace(ws); };
    ws.querySelector('#sh-dn').onclick = () => { sh.visibleRowStart = Math.min(40, sh.visibleRowStart + 4); renderSpreadsheetWorkspace(ws); };
    ws.querySelectorAll('td[data-cell]').forEach((td) => {
      td.onclick = () => { sh.selected = td.dataset.cell; renderSpreadsheetWorkspace(ws); };
    });
    const commit = () => {
      sh.cells[sh.selected] = ws.querySelector('#sh-formula').value;
      renderSpreadsheetWorkspace(ws);
    };
    ws.querySelector('#sh-apply').onclick = commit;
    ws.querySelector('#sh-formula').onkeydown = (e) => { if (e.key === 'Enter') commit(); };
  }

  // --- Mode 9: Table ---
  function renderTableWorkspace(ws) {
    const t = state.table;
    ws.innerHTML = `
      <div class="ws-title"><span>Table & Graph Generator</span><button id="tbl-gen" class="ws-btn">Generate</button></div>
      <div class="ws-grid" style="grid-template-columns: 1fr 1fr; gap:5px;">
        <label class="ws-row"><span style="font-size:11px;">f(x)=</span><input id="tbl-fx" class="ws-input" style="flex:1;" value="${t.fx}"/></label>
        <label class="ws-row"><span style="font-size:11px;">g(x)=</span><input id="tbl-gx" class="ws-input" style="flex:1;" value="${t.gx}"/></label>
      </div>
      <div class="ws-row" style="margin:5px 0;">
        <span style="font-size:11px;">Start</span><input id="tbl-st" type="number" step="any" class="ws-input" style="width:52px;" value="${t.start}"/>
        <span style="font-size:11px;">End</span><input id="tbl-en" type="number" step="any" class="ws-input" style="width:52px;" value="${t.end}"/>
        <span style="font-size:11px;">Step</span><input id="tbl-sp" type="number" step="any" class="ws-input" style="width:52px;" value="${t.step}"/>
      </div>
      ${t.rows.length ? `
        <table class="ws-table">
          <tr><th>x</th><th>f(x)</th>${t.gx.trim() ? '<th>g(x)</th>' : ''}</tr>
          ${t.rows.slice(0, 12).map((r) => `<tr><td>${r.x}</td><td>${r.fy}</td>${t.gx.trim() ? `<td>${r.gy}</td>` : ''}</tr>`).join('')}
        </table>
      ` : ''}
    `;

    const generate = () => {
      t.fx = ws.querySelector('#tbl-fx').value;
      t.gx = ws.querySelector('#tbl-gx').value;
      t.start = Number(ws.querySelector('#tbl-st').value);
      t.end = Number(ws.querySelector('#tbl-en').value);
      t.step = Number(ws.querySelector('#tbl-sp').value) || 1;
      t.rows = [];
      const ctx = buildEvalContext();
      const evalAt = (expr, x) => {
        if (!expr.trim()) return '';
        try {
          const r = parser.evaluateExpression(expr, { ...ctx, vars: { ...ctx.vars, x } });
          return typeof r.value === 'number' ? formatDecimal(r.value, state.settings) : 'ERR';
        } catch { return 'ERR'; }
      };
      const dir = t.end >= t.start ? Math.abs(t.step) : -Math.abs(t.step);
      for (let i = 0; i < 45; i++) {
        const x = t.start + i * dir;
        if ((dir > 0 && x > t.end + 1e-9) || (dir < 0 && x < t.end - 1e-9)) break;
        t.rows.push({ x: Number(x.toPrecision(8)), fy: evalAt(t.fx, x), gy: evalAt(t.gx, x) });
      }
      // Plot!
      const series = [];
      if (t.fx.trim()) {
        series.push({
          label: `f(x)=${t.fx}`,
          color: '#38bdf8',
          fn: (x) => parser.evaluateExpression(t.fx, { ...ctx, vars: { ...ctx.vars, x } }).value
        });
      }
      if (t.gx.trim()) {
        series.push({
          label: `g(x)=${t.gx}`,
          color: '#fb7185',
          fn: (x) => parser.evaluateExpression(t.gx, { ...ctx, vars: { ...ctx.vars, x } }).value
        });
      }
      UI.renderPlot(dom.plotContainer, {
        title: 'Table Function Plot',
        series,
        xMin: Math.min(t.start, t.end),
        xMax: Math.max(t.start, t.end)
      });
      renderTableWorkspace(ws);
    };
    ws.querySelector('#tbl-gen').onclick = generate;
  }

  // --- Mode 10: Equation / Func ---
  function renderEquationWorkspace(ws) {
    const eq = state.equation;
    const varNames = ['x', 'y', 'z', 'w'];
    const letterCoeffs = ['a', 'b', 'c', 'd', 'e'];

    ws.innerHTML = `
      <div class="ws-title">
        <span>Equation / Func</span>
        <div class="ws-row">
          <select id="eq-kind" class="ws-select">
            <option value="SIMUL" ${eq.kind === 'SIMUL' ? 'selected' : ''}>Simultaneous</option>
            <option value="POLY" ${eq.kind === 'POLY' ? 'selected' : ''}>Polynomial</option>
          </select>
          <select id="eq-dim" class="ws-select">
            ${(eq.kind === 'SIMUL' ? [2, 3, 4] : [2, 3, 4]).map((n) => `<option value="${n}" ${(eq.kind === 'SIMUL' ? eq.simulN : eq.polyDeg) === n ? 'selected' : ''}>${eq.kind === 'SIMUL' ? `${n} Unknowns` : `Degree ${n}`}</option>`).join('')}
          </select>
          <button id="eq-solve" class="ws-btn">Solve</button>
        </div>
      </div>
      ${eq.kind === 'SIMUL' ? `
        <table class="ws-table">
          <tr>${Array.from({ length: eq.simulN }, (_, j) => `<th>${varNames[j]}</th>`).join('')}<th>= c</th></tr>
          ${Array.from({ length: eq.simulN }, (_, i) => `
            <tr>
              ${Array.from({ length: eq.simulN }, (_, j) => `<td><input type="number" step="any" data-r="${i}" data-c="${j}" value="${eq.simulA[i][j]}"/></td>`).join('')}
              <td><input type="number" step="any" data-b="${i}" value="${eq.simulB[i]}"/></td>
            </tr>
          `).join('')}
        </table>
      ` : `
        <table class="ws-table">
          <tr>${Array.from({ length: eq.polyDeg + 1 }, (_, i) => `<th>${letterCoeffs[i]}x${eq.polyDeg - i > 1 ? `^${eq.polyDeg - i}` : eq.polyDeg - i === 1 ? '' : '⁰'}</th>`).join('')}</tr>
          <tr>${Array.from({ length: eq.polyDeg + 1 }, (_, i) => `<td><input type="number" step="any" data-p="${i}" value="${eq.polyCoeffs[i]}"/></td>`).join('')}</tr>
        </table>
      `}
      <div class="ws-result-box">${eq.result || 'Enter coefficients and click Solve.'}</div>
    `;

    ws.querySelector('#eq-kind').onchange = (e) => { eq.kind = e.target.value; eq.result = null; renderEquationWorkspace(ws); };
    ws.querySelector('#eq-dim').onchange = (e) => {
      const n = Number(e.target.value);
      if (eq.kind === 'SIMUL') eq.simulN = n;
      else eq.polyDeg = n;
      eq.result = null;
      renderEquationWorkspace(ws);
    };
    ws.querySelectorAll('input[data-r]').forEach((inp) => {
      inp.onchange = () => { eq.simulA[Number(inp.dataset.r)][Number(inp.dataset.c)] = Number(inp.value) || 0; };
    });
    ws.querySelectorAll('input[data-b]').forEach((inp) => {
      inp.onchange = () => { eq.simulB[Number(inp.dataset.b)] = Number(inp.value) || 0; };
    });
    ws.querySelectorAll('input[data-p]').forEach((inp) => {
      inp.onchange = () => { eq.polyCoeffs[Number(inp.dataset.p)] = Number(inp.value) || 0; };
    });

    ws.querySelector('#eq-solve').onclick = () => {
      if (eq.kind === 'SIMUL') {
        const A = eq.simulA.slice(0, eq.simulN).map((r) => r.slice(0, eq.simulN));
        const b = eq.simulB.slice(0, eq.simulN);
        const res = EquationEngine.solveSimultaneous(A, b);
        if (res.status === 'UNIQUE') {
          eq.result = res.roots.map((v, i) => `${varNames[i]} = <strong>${formatDecimal(v, state.settings)}</strong>`).join(' &nbsp;|&nbsp; ');
        } else {
          eq.result = res.status === 'NO_SOLUTION' ? 'No Solution' : 'Infinite Solutions';
        }
      } else {
        const coeffs = eq.polyCoeffs.slice(0, eq.polyDeg + 1);
        const res = EquationEngine.solvePolynomial(coeffs);
        if (res.status === 'OK') {
          let html = res.roots.map((z, i) => `x${i + 1} = <strong>${z.format(state.settings)}</strong>`).join(' &nbsp;|&nbsp; ');
          if (res.extremum) {
            html += `<br>${res.extremum.type}: (${formatDecimal(res.extremum.x, state.settings)}, ${formatDecimal(res.extremum.y, state.settings)})`;
          }
          eq.result = html;
          const realRoots = res.roots.filter((z) => z.isReal()).map((z) => z.re);
          UI.renderPlot(dom.plotContainer, {
            title: `Polynomial (Degree ${eq.polyDeg})`,
            roots: realRoots,
            series: [{ label: 'P(x)', color: '#38bdf8', fn: (x) => coeffs.reduce((a, c) => a * x + c, 0) }]
          });
        } else {
          eq.result = res.status;
        }
      }
      renderEquationWorkspace(ws);
    };
  }

  // --- Mode 11: Inequality ---
  function renderIneqWorkspace(ws) {
    const iq = state.ineq;
    ws.innerHTML = `
      <div class="ws-title">
        <span>Inequality</span>
        <div class="ws-row">
          <select id="iq-deg" class="ws-select">
            ${[2, 3, 4].map((d) => `<option value="${d}" ${iq.deg === d ? 'selected' : ''}>Degree ${d}</option>`).join('')}
          </select>
          <select id="iq-op" class="ws-select">
            ${['>', '<', '>=', '<='].map((op) => `<option value="${op}" ${iq.op === op ? 'selected' : ''}>${op} 0</option>`).join('')}
          </select>
          <button id="iq-solve" class="ws-btn">Solve</button>
        </div>
      </div>
      <table class="ws-table">
        <tr>${Array.from({ length: iq.deg + 1 }, (_, i) => `<th>x^${iq.deg - i}</th>`).join('')}</tr>
        <tr>${Array.from({ length: iq.deg + 1 }, (_, i) => `<td><input type="number" step="any" data-p="${i}" value="${iq.coeffs[i]}"/></td>`).join('')}</tr>
      </table>
      <div class="ws-result-box">${iq.result || 'Enter coefficients and click Solve.'}</div>
    `;
    ws.querySelector('#iq-deg').onchange = (e) => { iq.deg = Number(e.target.value); iq.result = null; renderIneqWorkspace(ws); };
    ws.querySelector('#iq-op').onchange = (e) => { iq.op = e.target.value; iq.result = null; renderIneqWorkspace(ws); };
    ws.querySelectorAll('input[data-p]').forEach((inp) => {
      inp.onchange = () => { iq.coeffs[Number(inp.dataset.p)] = Number(inp.value) || 0; };
    });
    ws.querySelector('#iq-solve').onclick = () => {
      const coeffs = iq.coeffs.slice(0, iq.deg + 1);
      const res = EquationEngine.solveInequality(coeffs, iq.op);
      if (res.allReals) iq.result = '<strong>All Real Numbers</strong>';
      else if (res.noSolution) iq.result = '<strong>No Solution</strong>';
      else {
        const f = (n) => formatDecimal(n, state.settings);
        iq.result = res.intervals.map((iv) => {
          if (iv.point) return `x = ${f(iv.left)}`;
          if (iv.left === -Infinity) return `x ${iv.rightClosed ? '≤' : '<'} ${f(iv.right)}`;
          if (iv.right === Infinity) return `${f(iv.left)} ${iv.leftClosed ? '≤' : '<'} x`;
          return `${f(iv.left)} ${iv.leftClosed ? '≤' : '<'} x ${iv.rightClosed ? '≤' : '<'} ${f(iv.right)}`;
        }).join(' , &nbsp; ');
      }
      UI.renderPlot(dom.plotContainer, {
        title: `Inequality P(x) ${iq.op} 0`,
        roots: res.roots || [],
        intervals: res.intervals || [],
        series: [{ label: 'P(x)', color: '#38bdf8', fn: (x) => coeffs.reduce((a, c) => a * x + c, 0) }]
      });
      renderIneqWorkspace(ws);
    };
  }

  // --- Mode 12: Ratio ---
  function renderRatioWorkspace(ws) {
    const rt = state.ratio;
    const isLeft = rt.mode === 'LEFT';
    ws.innerHTML = `
      <div class="ws-title">
        <span>Ratio Solver</span>
        <select id="rt-mode" class="ws-select">
          <option value="LEFT" ${isLeft ? 'selected' : ''}>1: A : B = X : D</option>
          <option value="RIGHT" ${!isLeft ? 'selected' : ''}>2: A : B = C : X</option>
        </select>
      </div>
      <div class="ws-row" style="margin:6px 0;">
        <input id="rt-a" type="number" step="any" class="ws-input" style="width:65px;" value="${rt.a}"/>
        <span>:</span>
        <input id="rt-b" type="number" step="any" class="ws-input" style="width:65px;" value="${rt.b}"/>
        <span>=</span>
        ${isLeft
          ? `<strong>X</strong> <span>:</span> <input id="rt-c" type="number" step="any" class="ws-input" style="width:65px;" value="${rt.cOrD}"/>`
          : `<input id="rt-c" type="number" step="any" class="ws-input" style="width:65px;" value="${rt.cOrD}"/> <span>:</span> <strong>X</strong>`}
        <button id="rt-solve" class="ws-btn">Solve</button>
      </div>
      <div class="ws-result-box">X = <strong>${rt.result}</strong></div>
    `;
    ws.querySelector('#rt-mode').onchange = (e) => { rt.mode = e.target.value; renderRatioWorkspace(ws); };
    ws.querySelector('#rt-solve').onclick = () => {
      rt.a = Number(ws.querySelector('#rt-a').value) || 0;
      rt.b = Number(ws.querySelector('#rt-b').value) || 0;
      rt.cOrD = Number(ws.querySelector('#rt-c').value) || 0;
      try {
        rt.result = formatDecimal(RatioEngine.solve(rt.mode, rt.a, rt.b, rt.cOrD), state.settings);
      } catch (e) {
        rt.result = e.message;
      }
      renderRatioWorkspace(ws);
    };
  }

  // =========================================================================
  // LCD OVERLAY MENUS (MENU, SETUP, OPTN, CONST, CONV, HYP, CALC, SOLVE, RECALL, RESET)
  // =========================================================================
  function openOverlay(type) {
    state.overlay = { type };
    renderOverlay();
  }

  function closeOverlay() {
    state.overlay = null;
    renderOverlay();
  }

  function renderOverlay() {
    const ov = dom.viewOverlay;
    if (!state.overlay) {
      ov.classList.add('hidden');
      ov.innerHTML = '';
      return;
    }
    ov.classList.remove('hidden');
    const type = state.overlay.type;

    const head = (title) => `
      <div class="overlay-head">
        <span>${title}</span>
        <button class="ws-btn secondary" id="ov-close">✕</button>
      </div>
    `;

    if (type === 'MENU') {
      ov.innerHTML = head('CASIO ClassWiz — Select Mode (1–C)') + `
        <div class="menu-grid-12">
          ${MODES.map((m) => `
            <button class="menu-tile ${state.mode === m.id ? 'active' : ''}" data-mode="${m.id}">
              <span class="menu-tile-icon">${m.num}: ${m.icon}</span>
              <span class="menu-tile-name">${m.name}</span>
            </button>
          `).join('')}
        </div>
      `;
      ov.querySelectorAll('.menu-tile').forEach((btn) => {
        btn.onclick = () => switchMode(btn.dataset.mode);
      });
    } else if (type === 'SETUP') {
      const s = state.settings;
      ov.innerHTML = head('SETUP Configuration') + `
        <div class="ws-grid" style="grid-template-columns: 1fr 1fr; gap:6px; font-size:11px;">
          <label class="ws-row">I/O:
            <select id="st-io" class="ws-select">
              <option value="MathIO" ${s.ioFormat === 'MathIO' ? 'selected' : ''}>MathI/MathO</option>
              <option value="MathDecO" ${s.ioFormat === 'MathDecO' ? 'selected' : ''}>MathI/DecO</option>
              <option value="LineDecO" ${s.ioFormat === 'LineDecO' ? 'selected' : ''}>LineI/DecO</option>
            </select>
          </label>
          <label class="ws-row">Angle:
            <select id="st-ang" class="ws-select">
              <option value="Deg" ${s.angleUnit === 'Deg' ? 'selected' : ''}>1: Degree</option>
              <option value="Rad" ${s.angleUnit === 'Rad' ? 'selected' : ''}>2: Radian</option>
              <option value="Gra" ${s.angleUnit === 'Gra' ? 'selected' : ''}>3: Gradian</option>
            </select>
          </label>
          <label class="ws-row">Format:
            <select id="st-num" class="ws-select">
              <option value="Norm1" ${s.numberFormat === 'Norm1' ? 'selected' : ''}>Norm 1</option>
              <option value="Norm2" ${s.numberFormat === 'Norm2' ? 'selected' : ''}>Norm 2</option>
              <option value="Fix" ${s.numberFormat === 'Fix' ? 'selected' : ''}>Fix</option>
              <option value="Sci" ${s.numberFormat === 'Sci' ? 'selected' : ''}>Sci</option>
            </select>
            <input id="st-dig" type="number" min="0" max="9" class="ws-input" style="width:42px;" value="${s.numberDigits}"/>
          </label>
          <label class="ws-row">Fraction:
            <select id="st-frac" class="ws-select">
              <option value="d/c" ${s.fractionFormat === 'd/c' ? 'selected' : ''}>d/c (Improper)</option>
              <option value="ab/c" ${s.fractionFormat === 'ab/c' ? 'selected' : ''}>ab/c (Mixed)</option>
            </select>
          </label>
          <label class="ws-row">Complex:
            <select id="st-cmplx" class="ws-select">
              <option value="a+bi" ${s.complexFormat === 'a+bi' ? 'selected' : ''}>a+bi</option>
              <option value="r∠θ" ${s.complexFormat === 'r∠θ' ? 'selected' : ''}>r∠θ</option>
            </select>
          </label>
          <label class="ws-row">Digit Sep:
            <select id="st-sep" class="ws-select">
              <option value="off" ${!s.digitSeparator ? 'selected' : ''}>Off</option>
              <option value="on" ${s.digitSeparator ? 'selected' : ''}>On</option>
            </select>
          </label>
        </div>
      `;
      ov.querySelector('#st-io').onchange = (e) => { s.ioFormat = e.target.value; renderAll(); };
      ov.querySelector('#st-ang').onchange = (e) => { s.angleUnit = e.target.value; renderAll(); };
      ov.querySelector('#st-num').onchange = (e) => { s.numberFormat = e.target.value; renderAll(); };
      ov.querySelector('#st-dig').onchange = (e) => { s.numberDigits = Math.max(0, Math.min(9, Number(e.target.value) || 0)); renderAll(); };
      ov.querySelector('#st-frac').onchange = (e) => { s.fractionFormat = e.target.value; renderAll(); };
      ov.querySelector('#st-cmplx').onchange = (e) => { s.complexFormat = e.target.value; renderAll(); };
      ov.querySelector('#st-sep').onchange = (e) => { s.digitSeparator = e.target.value === 'on'; renderAll(); };
    } else if (type === 'OPTN') {
      const items = getOptnItemsForMode();
      ov.innerHTML = head(`OPTN — ${state.mode}`) + `
        <div class="optn-list">
          ${items.map((it, idx) => `
            <button class="optn-item" data-idx="${idx}">
              <span>${idx + 1}: ${it.label}</span>
              <code>${it.hint || ''}</code>
            </button>
          `).join('')}
        </div>
      `;
      ov.querySelectorAll('.optn-item').forEach((btn) => {
        btn.onclick = () => {
          items[Number(btn.dataset.idx)].action();
          closeOverlay();
          renderAll();
        };
      });
    } else if (type === 'HYP') {
      const fns = ['sinh(', 'cosh(', 'tanh(', 'sinh⁻¹(', 'cosh⁻¹(', 'tanh⁻¹('];
      ov.innerHTML = head('Hyperbolic Functions') + `
        <div class="optn-list">
          ${fns.map((fn, i) => `<button class="optn-item" data-fn="${fn}"><span>${i + 1}: ${fn.slice(0, -1)}</span><code>${fn})</code></button>`).join('')}
        </div>
      `;
      ov.querySelectorAll('.optn-item').forEach((btn) => {
        btn.onclick = () => { insertText(btn.dataset.fn + ')', 1); closeOverlay(); renderExpressionScreen(); };
      });
    } else if (type === 'CONST') {
      ov.innerHTML = head('47 Scientific Constants (Click to Insert)') + `
        <input id="ov-const-search" class="ws-input" style="width:100%;margin-bottom:5px;" placeholder="Filter e.g. 28, c0, Planck..."/>
        <div class="optn-list" id="ov-const-list"></div>
      `;
      const renderList = (q = '') => {
        const list = ov.querySelector('#ov-const-list');
        const ql = q.toLowerCase();
        const filtered = CONSTANTS.filter((c) => c.code.includes(ql) || c.symbol.toLowerCase().includes(ql) || c.name.toLowerCase().includes(ql));
        list.innerHTML = filtered.map((c) => `
          <button class="optn-item" data-val="${c.value}">
            <span>${c.code}: ${c.symbol} (${c.name})</span>
            <code>${c.value} ${c.unit}</code>
          </button>
        `).join('');
        list.querySelectorAll('.optn-item').forEach((b) => {
          b.onclick = () => { insertText(String(b.dataset.val)); closeOverlay(); renderExpressionScreen(); };
        });
      };
      renderList();
      ov.querySelector('#ov-const-search').oninput = (e) => renderList(e.target.value);
    } else if (type === 'CONV') {
      ov.innerHTML = head('40 Unit Conversions (Converts current result or Ans)') + `
        <input id="ov-conv-search" class="ws-input" style="width:100%;margin-bottom:5px;" placeholder="Filter e.g. km, mile, °C..."/>
        <div class="optn-list" id="ov-conv-list"></div>
      `;
      const renderList = (q = '') => {
        const list = ov.querySelector('#ov-conv-list');
        const ql = q.toLowerCase();
        const filtered = CONVERSIONS.filter((c) => c.code.includes(ql) || c.from.toLowerCase().includes(ql) || c.to.toLowerCase().includes(ql));
        list.innerHTML = filtered.map((c) => `
          <button class="optn-item" data-code="${c.code}">
            <span>${c.code}: ${c.from} ▶ ${c.to}</span>
            <code>${c.cat}</code>
          </button>
        `).join('');
        list.querySelectorAll('.optn-item').forEach((b) => {
          b.onclick = () => {
            const conv = CONVERSIONS.find((x) => x.code === b.dataset.code);
            let inputVal = typeof state.lastResult.raw === 'number' ? state.lastResult.raw : 1;
            if (state.expr.trim()) {
              try {
                const ev = parser.evaluateExpression(state.expr, buildEvalContext());
                if (typeof ev.value === 'number') inputVal = ev.value;
              } catch { /* fallback */ }
            }
            const out = conv.fn(inputVal);
            state.vars.Ans = out;
            state.lastResult = { raw: out, exact: null, isError: false, displayMode: 'DEC', engShift: null };
            pushHistory(`${inputVal} ${conv.from} ▶ ${conv.to}`, `${formatDecimal(out, state.settings)} ${conv.to}`);
            closeOverlay();
            renderAll();
          };
        });
      };
      renderList();
      ov.querySelector('#ov-conv-search').oninput = (e) => renderList(e.target.value);
    } else if (type === 'CALC') {
      const vars = parser.extractVariables(state.expr);
      ov.innerHTML = head('CALC — Evaluate Expression with Variables') + (vars.length === 0
        ? `<div class="ws-result-box">No variables (A–F, x, y) found in expression. Click Evaluate to run.</div>
           <button id="ov-calc-run" class="ws-btn" style="margin-top:6px;">Evaluate</button>`
        : `<div class="ws-grid" style="grid-template-columns:repeat(2,1fr);">
             ${vars.map((v) => `<label class="ws-row"><strong style="min-width:20px;">${v}=</strong><input class="ws-input" style="flex:1;" type="number" step="any" data-v="${v}" value="${state.vars[v] || 0}"/></label>`).join('')}
           </div>
           <button id="ov-calc-run" class="ws-btn" style="margin-top:6px;">Evaluate</button>`
      );
      ov.querySelectorAll('input[data-v]').forEach((inp) => {
        inp.onchange = () => { state.vars[inp.dataset.v] = Number(inp.value) || 0; };
      });
      ov.querySelector('#ov-calc-run').onclick = () => { closeOverlay(); evaluateCurrent('AUTO'); };
    } else if (type === 'SOLVE') {
      ov.innerHTML = head('SOLVE (Newton-Raphson Root Finder)') + `
        <div class="ws-row" style="margin-bottom:6px;">
          <span style="font-size:11px;">Solve for:</span>
          <input id="slv-var" class="ws-input" style="width:45px;" value="x"/>
          <span style="font-size:11px;">Initial guess:</span>
          <input id="slv-guess" type="number" step="any" class="ws-input" style="width:70px;" value="${state.vars.x || 0}"/>
          <button id="slv-run" class="ws-btn">Solve</button>
        </div>
        <div id="slv-out" class="ws-result-box">Equation: <code>${state.expr || '(enter equation with =)'}</code></div>
      `;
      ov.querySelector('#slv-run').onclick = () => {
        const sv = ov.querySelector('#slv-var').value.trim() || 'x';
        const guess = Number(ov.querySelector('#slv-guess').value) || 0;
        try {
          const res = parser.solveEquation(state.expr, sv, guess, buildEvalContext());
          state.vars[sv] = res.root;
          state.vars.Ans = res.root;
          ov.querySelector('#slv-out').innerHTML = `${sv} = <strong>${formatDecimal(res.root, state.settings)}</strong><br>L − R = ${res.residual.toExponential(2)}`;
          pushHistory(`SOLVE(${state.expr}, ${sv})`, `${sv} = ${formatDecimal(res.root, state.settings)}`);
          renderRegisters();
        } catch (e) {
          ov.querySelector('#slv-out').textContent = e.message;
        }
      };
    } else if (type === 'RECALL') {
      const keys = ['A', 'B', 'C', 'D', 'E', 'F', 'M', 'x', 'y'];
      ov.innerHTML = head('RECALL Variable') + `
        <div class="optn-list">
          ${keys.map((k) => `<button class="optn-item" data-k="${k}"><span>${k}</span><code>${String(state.vars[k])}</code></button>`).join('')}
        </div>
      `;
      ov.querySelectorAll('.optn-item').forEach((btn) => {
        btn.onclick = () => { insertText(btn.dataset.k); closeOverlay(); renderExpressionScreen(); };
      });
    } else if (type === 'RESET') {
      ov.innerHTML = head('RESET / CLEAR') + `
        <div class="optn-list">
          <button class="optn-item" id="rst-setup"><span>1: Setup Data</span><code>Reset defaults</code></button>
          <button class="optn-item" id="rst-mem"><span>2: Memory</span><code>Clear A–F, M, x, y, Ans</code></button>
          <button class="optn-item" id="rst-all"><span>3: Initialize All</span><code>Factory reset</code></button>
        </div>
      `;
      ov.querySelector('#rst-setup').onclick = () => {
        state.settings = { ioFormat: 'MathIO', angleUnit: 'Deg', numberFormat: 'Norm1', numberDigits: 3, fractionFormat: 'd/c', complexFormat: 'a+bi', statFreq: true, digitSeparator: false, decimalMark: 'Dot' };
        closeOverlay(); renderAll();
      };
      ov.querySelector('#rst-mem').onclick = () => {
        state.vars = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, M: 0, x: 0, y: 0, Ans: 0, PreAns: 0 };
        closeOverlay(); renderAll();
      };
      ov.querySelector('#rst-all').onclick = () => {
        state.history = [];
        state.vars = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, M: 0, x: 0, y: 0, Ans: 0, PreAns: 0 };
        state.expr = ''; state.cursor = 0;
        switchMode('COMP');
      };
    }

    const closeBtn = ov.querySelector('#ov-close');
    if (closeBtn) closeBtn.onclick = closeOverlay;
  }

  function getOptnItemsForMode() {
    if (state.mode === 'CMPLX') {
      return [
        { label: 'Argument', hint: 'Arg(z)', action: () => insertText('Arg()', 1) },
        { label: 'Conjugate', hint: 'Conjg(z)', action: () => insertText('Conjg()', 1) },
        { label: 'Real Part', hint: 'ReP(z)', action: () => insertText('ReP()', 1) },
        { label: 'Imaginary Part', hint: 'ImP(z)', action: () => insertText('ImP()', 1) },
        { label: 'Convert ▶ r∠θ', hint: 'Polar', action: () => { state.lastResult.forceComplexFmt = 'r∠θ'; } },
        { label: 'Convert ▶ a+bi', hint: 'Rect', action: () => { state.lastResult.forceComplexFmt = 'a+bi'; } }
      ];
    }
    if (state.mode === 'BASE-N') {
      return [
        { label: 'Switch to DEC (Base 10)', hint: 'DEC', action: () => { state.baseN.base = 'DEC'; } },
        { label: 'Switch to HEX (Base 16)', hint: 'HEX', action: () => { state.baseN.base = 'HEX'; } },
        { label: 'Switch to BIN (Base 2)', hint: 'BIN', action: () => { state.baseN.base = 'BIN'; } },
        { label: 'Switch to OCT (Base 8)', hint: 'OCT', action: () => { state.baseN.base = 'OCT'; } },
        { label: 'Bitwise AND', hint: 'and', action: () => insertText(' and ') },
        { label: 'Bitwise OR', hint: 'or', action: () => insertText(' or ') },
        { label: 'Bitwise XOR', hint: 'xor', action: () => insertText(' xor ') },
        { label: 'Bitwise XNOR', hint: 'xnor', action: () => insertText(' xnor ') },
        { label: 'Bitwise NOT', hint: 'Not()', action: () => insertText('Not()', 1) },
        { label: 'Two’s Comp Neg', hint: 'Neg()', action: () => insertText('Neg()', 1) }
      ];
    }
    if (state.mode === 'MATRIX') {
      return [
        { label: 'Edit Matrix (MatA–D)', hint: 'Editor', action: () => { state.matrix.view = 'EDIT'; } },
        { label: 'Matrix Calc Screen', hint: 'Calc', action: () => { state.matrix.view = 'CALC'; } },
        { label: 'Insert MatA / MatB / MatC / MatD', hint: 'MatA', action: () => { state.matrix.view = 'CALC'; insertText('MatA'); } },
        { label: 'Determinant', hint: 'Det()', action: () => { state.matrix.view = 'CALC'; insertText('Det()', 1); } },
        { label: 'Transpose', hint: 'Trn()', action: () => { state.matrix.view = 'CALC'; insertText('Trn()', 1); } },
        { label: 'Row Echelon (Ref)', hint: 'Ref()', action: () => { state.matrix.view = 'CALC'; insertText('Ref()', 1); } },
        { label: 'Reduced Row Echelon', hint: 'Rref()', action: () => { state.matrix.view = 'CALC'; insertText('Rref()', 1); } },
        { label: 'Identity Matrix', hint: 'Identity(n)', action: () => { state.matrix.view = 'CALC'; insertText('Identity(3)', 0); } }
      ];
    }
    if (state.mode === 'VECTOR') {
      return [
        { label: 'Edit Vector (VctA–D)', hint: 'Editor', action: () => { state.vector.view = 'EDIT'; } },
        { label: 'Vector Calc Screen', hint: 'Calc', action: () => { state.vector.view = 'CALC'; } },
        { label: 'Insert VctA / VctB', hint: 'VctA', action: () => { state.vector.view = 'CALC'; insertText('VctA'); } },
        { label: 'Dot Product', hint: '•', action: () => { state.vector.view = 'CALC'; insertText('•'); } },
        { label: 'Angle Between Vectors', hint: 'Angle(u,v)', action: () => { state.vector.view = 'CALC'; insertText('Angle(VctA,VctB)', 0); } },
        { label: 'Unit Vector', hint: 'UnitV()', action: () => { state.vector.view = 'CALC'; insertText('UnitV()', 1); } }
      ];
    }
    return [
      { label: 'Hyperbolic Functions', hint: 'sinh..tanh⁻¹', action: () => setTimeout(() => openOverlay('HYP'), 0) },
      { label: 'Angle Unit: Degree', hint: 'Deg', action: () => { state.settings.angleUnit = 'Deg'; } },
      { label: 'Angle Unit: Radian', hint: 'Rad', action: () => { state.settings.angleUnit = 'Rad'; } },
      { label: 'Angle Unit: Gradian', hint: 'Gra', action: () => { state.settings.angleUnit = 'Gra'; } },
      { label: 'Summation Σ(f(x),a,b)', hint: 'sum', action: () => insertText('sum(x,1,10)', 0) },
      { label: 'Product Π(f(x),a,b)', hint: 'prod', action: () => insertText('prod(x,1,5)', 0) },
      { label: 'DMS (° ′ ″) Format Result', hint: '° ′ ″', action: () => {
        if (typeof state.lastResult.raw === 'number') {
          state.lastResult.displayMode = 'FACT';
          state.lastResult.factText = formatDMS(state.lastResult.raw);
        }
      } }
    ];
  }

  // =========================================================================
  // COMPANION PANEL (TAPE, PLOTTER, REGISTERS, LIBRARY)
  // =========================================================================
  function pushHistory(expr, resultText) {
    state.history.unshift({
      expr,
      resultText,
      mode: state.mode,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    });
    if (state.history.length > 60) state.history.pop();
    state.historyIdx = -1;
    renderHistory();
  }

  function renderHistory() {
    if (state.history.length === 0) {
      dom.historyList.innerHTML = `<div class="empty-state">No calculations yet. Try <code>sin(60)</code>, <code>integrate(x^2,0,3)</code>, or switch modes with <strong>MENU</strong>.</div>`;
      return;
    }
    dom.historyList.innerHTML = state.history.map((h, i) => `
      <div class="history-card" data-idx="${i}">
        <div class="history-meta"><span>${h.mode}</span><span>${h.time}</span></div>
        <div class="history-expr">${h.expr}</div>
        <div class="history-res">${h.resultText}</div>
      </div>
    `).join('');
    dom.historyList.querySelectorAll('.history-card').forEach((card) => {
      card.onclick = () => {
        const item = state.history[Number(card.dataset.idx)];
        state.expr = item.expr;
        state.cursor = state.expr.length;
        renderExpressionScreen();
      };
    });
  }

  function plotCurrentCompExpression(exprStr) {
    const ctx = buildEvalContext();
    UI.renderPlot(dom.plotContainer, {
      title: `f(x) = ${exprStr}`,
      series: [{
        label: exprStr,
        color: '#38bdf8',
        fn: (x) => parser.evaluateExpression(exprStr, { ...ctx, vars: { ...ctx.vars, x } }).value
      }]
    });
  }

  function renderRegisters() {
    const keys = ['Ans', 'PreAns', 'M', 'A', 'B', 'C', 'D', 'E', 'F', 'x', 'y'];
    dom.registersGrid.innerHTML = keys.map((k) => {
      const v = state.vars[k];
      const disp = v instanceof Complex ? v.format(state.settings) : formatDecimal(Number(v) || 0, state.settings);
      return `
        <div class="reg-card" data-k="${k}">
          <span class="reg-name">${k}</span>
          <span class="reg-val">${disp}</span>
        </div>
      `;
    }).join('');
    dom.registersGrid.querySelectorAll('.reg-card').forEach((c) => {
      c.onclick = () => {
        insertText(c.dataset.k);
        renderExpressionScreen();
      };
    });
  }

  function renderLibrary() {
    const q = (dom.libSearch.value || '').trim().toLowerCase();
    const filter = dom.libFilter.value;
    const rows = [];

    if (filter === 'all' || filter === 'const') {
      CONSTANTS.filter((c) => !q || c.code.includes(q) || c.symbol.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)).forEach((c) => {
        rows.push(`
          <div class="lib-item" data-insert="${c.value}">
            <div><span class="lib-code">C${c.code}</span><strong>${c.symbol}</strong> — ${c.name}</div>
            <div class="lib-val">${c.value} ${c.unit}</div>
          </div>
        `);
      });
    }
    if (filter === 'all' || filter === 'conv') {
      CONVERSIONS.filter((c) => !q || c.code.includes(q) || c.from.toLowerCase().includes(q) || c.to.toLowerCase().includes(q) || c.cat.toLowerCase().includes(q)).forEach((c) => {
        rows.push(`
          <div class="lib-item" data-conv="${c.code}">
            <div><span class="lib-code">V${c.code}</span>${c.from} ▶ ${c.to}</div>
            <div class="lib-val">${c.cat}</div>
          </div>
        `);
      });
    }
    if (filter === 'keys') {
      const shortcuts = [
        ['0–9, ., +, -, *, /, ^, (, )', 'Direct math input'],
        ['Enter', 'Evaluate (=)'],
        ['Backspace / Delete', 'DEL token'],
        ['Escape', 'AC / Close menu'],
        ['Arrow Left / Right', 'Move cursor in Natural Display'],
        ['Arrow Up / Down', 'Replay history'],
        ['Alt + S', 'Toggle S⇔D (Exact ↔ Decimal)'],
        ['Alt + M', 'Open 12-Mode MENU']
      ];
      shortcuts.forEach(([k, desc]) => {
        rows.push(`<div class="lib-item"><div><strong>${k}</strong></div><div class="lib-val">${desc}</div></div>`);
      });
    }

    dom.libList.innerHTML = rows.join('') || '<div class="empty-state">No matching entries.</div>';
    dom.libList.querySelectorAll('[data-insert]').forEach((el) => {
      el.onclick = () => { insertText(el.dataset.insert); renderExpressionScreen(); };
    });
    dom.libList.querySelectorAll('[data-conv]').forEach((el) => {
      el.onclick = () => {
        const conv = CONVERSIONS.find((c) => c.code === el.dataset.conv);
        const val = typeof state.lastResult.raw === 'number' ? state.lastResult.raw : 1;
        const out = conv.fn(val);
        state.vars.Ans = out;
        state.lastResult = { raw: out, exact: null, isError: false, displayMode: 'DEC', engShift: null };
        pushHistory(`${val} ${conv.from} ▶ ${conv.to}`, `${formatDecimal(out, state.settings)} ${conv.to}`);
        renderAll();
      };
    });
  }

  // =========================================================================
  // TOPBAR & GLOBAL KEYBOARD LISTENERS
  // =========================================================================
  function bindEvents() {
    document.getElementById('btn-quick-mode').onclick = () => openOverlay('MENU');
    document.getElementById('btn-quick-angle').onclick = () => {
      const order = ['Deg', 'Rad', 'Gra'];
      state.settings.angleUnit = order[(order.indexOf(state.settings.angleUnit) + 1) % 3];
      renderAll();
    };

    document.querySelectorAll('.theme-btn').forEach((btn) => {
      btn.onclick = () => {
        document.documentElement.setAttribute('data-theme', btn.dataset.theme);
        document.querySelectorAll('.theme-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      };
    });

    const soundBtn = document.getElementById('btn-sound-toggle');
    soundBtn.onclick = () => {
      state.soundEnabled = !state.soundEnabled;
      soundBtn.setAttribute('aria-pressed', String(state.soundEnabled));
      document.getElementById('sound-icon').textContent = state.soundEnabled ? '🔊' : '🔇';
    };

    document.getElementById('btn-panel-toggle').onclick = () => {
      document.querySelector('.workspace').classList.toggle('panel-hidden');
    };

    document.querySelectorAll('.comp-tab').forEach((tab) => {
      tab.onclick = () => {
        document.querySelectorAll('.comp-tab').forEach((t) => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        document.querySelectorAll('.comp-pane').forEach((p) => p.classList.remove('active'));
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        document.getElementById(`pane-${tab.dataset.tab}`).classList.add('active');
      };
    });

    document.getElementById('btn-clear-history').onclick = () => { state.history = []; renderHistory(); };
    document.getElementById('btn-clear-vars').onclick = () => {
      state.vars = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, M: 0, x: 0, y: 0, Ans: 0, PreAns: 0 };
      renderRegisters();
      updateIndicators();
    };
    document.getElementById('btn-plot-current').onclick = () => {
      const target = state.expr.trim() || 'sin(x)';
      plotCurrentCompExpression(target);
    };

    dom.libSearch.oninput = renderLibrary;
    dom.libFilter.onchange = renderLibrary;

    // Global physical keyboard support (when not focused inside a form input/select)
    document.addEventListener('keydown', (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (e.altKey && e.key.toLowerCase() === 's') { e.preventDefault(); toggleSD(); return; }
      if (e.altKey && e.key.toLowerCase() === 'm') { e.preventDefault(); openOverlay('MENU'); return; }

      const directMap = {
        '0': 'k0', '1': 'k1', '2': 'k2', '3': 'k3', '4': 'k4',
        '5': 'k5', '6': 'k6', '7': 'k7', '8': 'k8', '9': 'k9',
        '.': 'dot', '+': 'add', '-': 'sub', '*': 'mul', '/': 'div',
        '(': 'lparen', ')': 'rparen', 'Enter': 'eq', '=': 'eq',
        'Backspace': 'del', 'Escape': 'ac',
        'ArrowLeft': 'left', 'ArrowRight': 'right', 'ArrowUp': 'up', 'ArrowDown': 'down'
      };
      if (directMap[e.key]) {
        e.preventDefault();
        handleKeyPress(directMap[e.key]);
        return;
      }
      if (e.key === '^') { e.preventDefault(); insertText('^()', 1); renderExpressionScreen(); return; }
      if (e.key === '!') { e.preventDefault(); insertText('!'); renderExpressionScreen(); return; }
      if (/^[a-fx-y]$/i.test(e.key) && !e.ctrlKey && !e.metaKey) {
        if (state.mode === 'BASE-N' && state.baseN.base === 'HEX' && /^[a-f]$/i.test(e.key)) {
          e.preventDefault(); insertText(e.key.toUpperCase()); renderExpressionScreen(); return;
        }
        if (e.key.toLowerCase() === 'x' || e.key.toLowerCase() === 'y') {
          e.preventDefault(); insertText(e.key.toLowerCase()); renderExpressionScreen();
        }
      }
    });
  }

  // =========================================================================
  // INITIALIZE
  // =========================================================================
  function init() {
    buildKeypad();
    bindEvents();
    renderAll();
    renderHistory();
    renderLibrary();
    plotCurrentCompExpression('sin(x) + 0.3*x');
  }

  init();
})();
