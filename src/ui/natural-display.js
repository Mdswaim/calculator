(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CasioUI = root.CasioUI || {};
    Object.assign(root.CasioUI, factory());
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CURSOR_CHAR = '\uE000';

  function escapeHtml(s) {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function replaceCursorAndSymbols(html) {
    return html
      .replace(/\*/g, '×')
      .replace(/pi\b/g, 'π')
      .replace(new RegExp(CURSOR_CHAR, 'g'), '<span class="lcd-cursor" aria-hidden="true"></span>');
  }

  /**
   * Splits top-level comma-separated arguments inside (...) respecting nested parens.
   */
  function splitTopArgs(str) {
    const args = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if (ch === ',' && depth === 0) {
        args.push(str.slice(start, i));
        start = i + 1;
      }
    }
    args.push(str.slice(start));
    return args;
  }

  function findMatchingParen(s, openIdx) {
    let depth = 0;
    for (let i = openIdx; i < s.length; i++) {
      if (s[i] === '(') depth++;
      else if (s[i] === ')') {
        depth--;
        if (depth === 0) return i;
      }
    }
    return -1;
  }

  /**
   * Recursively formats an expression string (possibly containing CURSOR_CHAR)
   * into 2D Natural Textbook Display HTML.
   */
  function renderNaturalHtml(expr) {
    if (!expr) return '<span class="lcd-cursor"></span>';

    let out = '';
    let i = 0;
    while (i < expr.length) {
      // Check for structured function calls: sqrt(...), cbrt(...), nroot(...), logab(...), abs(...), integrate(...), deriv(...), sum(...), prod(...)
      const rest = expr.slice(i);
      const fnMatch = rest.match(/^(sqrt|cbrt|nroot|logab|abs|integrate|deriv|sum|prod)\(/);
      if (fnMatch) {
        const fn = fnMatch[1];
        const openIdx = i + fn.length;
        const closeIdx = findMatchingParen(expr, openIdx);
        if (closeIdx !== -1) {
          const inner = expr.slice(openIdx + 1, closeIdx);
          const args = splitTopArgs(inner);
          if (fn === 'sqrt') {
            out += `<span class="nd-sqrt"><span class="nd-sqrt-sign">√</span><span class="nd-sqrt-body">${renderNaturalHtml(inner)}</span></span>`;
            i = closeIdx + 1;
            continue;
          }
          if (fn === 'cbrt') {
            out += `<span class="nd-nroot"><sup class="nd-root-idx">3</sup><span class="nd-sqrt"><span class="nd-sqrt-sign">√</span><span class="nd-sqrt-body">${renderNaturalHtml(inner)}</span></span></span>`;
            i = closeIdx + 1;
            continue;
          }
          if (fn === 'nroot' && args.length === 2) {
            out += `<span class="nd-nroot"><sup class="nd-root-idx">${renderNaturalHtml(args[0])}</sup><span class="nd-sqrt"><span class="nd-sqrt-sign">√</span><span class="nd-sqrt-body">${renderNaturalHtml(args[1])}</span></span></span>`;
            i = closeIdx + 1;
            continue;
          }
          if (fn === 'logab' && args.length === 2) {
            out += `<span class="nd-fn">log<sub class="nd-sub">${renderNaturalHtml(args[0])}</sub>(${renderNaturalHtml(args[1])})</span>`;
            i = closeIdx + 1;
            continue;
          }
          if (fn === 'abs') {
            out += `<span class="nd-abs">|${renderNaturalHtml(inner)}|</span>`;
            i = closeIdx + 1;
            continue;
          }
          if (fn === 'integrate' && args.length === 3) {
            out += `<span class="nd-calc"><span class="nd-calc-op"><span class="nd-calc-top">${renderNaturalHtml(args[2])}</span><span class="nd-calc-sym">∫</span><span class="nd-calc-bot">${renderNaturalHtml(args[1])}</span></span>(${renderNaturalHtml(args[0])})dx</span>`;
            i = closeIdx + 1;
            continue;
          }
          if (fn === 'deriv' && args.length === 2) {
            out += `<span class="nd-deriv"><span class="nd-frac nd-frac-sm"><span class="nd-num">d</span><span class="nd-den">dx</span></span>(${renderNaturalHtml(args[0])})<span class="nd-at">|<sub>x=${renderNaturalHtml(args[1])}</sub></span></span>`;
            i = closeIdx + 1;
            continue;
          }
          if ((fn === 'sum' || fn === 'prod') && args.length === 3) {
            const sym = fn === 'sum' ? 'Σ' : 'Π';
            out += `<span class="nd-calc"><span class="nd-calc-op"><span class="nd-calc-top">${renderNaturalHtml(args[2])}</span><span class="nd-calc-sym">${sym}</span><span class="nd-calc-bot">x=${renderNaturalHtml(args[1])}</span></span>(${renderNaturalHtml(args[0])})</span>`;
            i = closeIdx + 1;
            continue;
          }
        }
      }

      // Check for fraction pattern: (A)/(B) or simple token/token when followed by /
      if (expr[i] === '(') {
        const closeIdx = findMatchingParen(expr, i);
        if (closeIdx !== -1 && expr[closeIdx + 1] === '/' && expr[closeIdx + 2] === '(') {
          const denClose = findMatchingParen(expr, closeIdx + 2);
          if (denClose !== -1) {
            const num = expr.slice(i + 1, closeIdx);
            const den = expr.slice(closeIdx + 3, denClose);
            out += `<span class="nd-frac"><span class="nd-num">${renderNaturalHtml(num)}</span><span class="nd-den">${renderNaturalHtml(den)}</span></span>`;
            i = denClose + 1;
            continue;
          }
        }
      }

      // Check for exponent ^( ... ) or ^digit/char
      if (expr[i] === '^') {
        if (expr[i + 1] === '(') {
          const closeIdx = findMatchingParen(expr, i + 1);
          if (closeIdx !== -1) {
            const expInner = expr.slice(i + 2, closeIdx);
            out += `<sup class="nd-sup">${renderNaturalHtml(expInner)}</sup>`;
            i = closeIdx + 1;
            continue;
          }
        } else {
          // Capture short token after ^
          const m = expr.slice(i + 1).match(/^([\d\uE000A-Za-zπ]+)/);
          if (m) {
            out += `<sup class="nd-sup">${renderNaturalHtml(m[1])}</sup>`;
            i += 1 + m[1].length;
            continue;
          }
        }
      }

      // Check for simple inline fraction digits/vars like 3/4 (only if preceded by start or operator and not part of already-parsed paren)
      const simpleFrac = expr.slice(i).match(/^([0-9A-Za-zπ.\uE000]+)\/([0-9A-Za-zπ.\uE000]+)/);
      if (simpleFrac && (i === 0 || /[+\-*/^(,= \uE000]/.test(expr[i - 1]))) {
        // Make sure it's not followed by another / or ^ right away ambiguously
        out += `<span class="nd-frac"><span class="nd-num">${replaceCursorAndSymbols(escapeHtml(simpleFrac[1]))}</span><span class="nd-den">${replaceCursorAndSymbols(escapeHtml(simpleFrac[2]))}</span></span>`;
        i += simpleFrac[0].length;
        continue;
      }

      out += replaceCursorAndSymbols(escapeHtml(expr[i]));
      i++;
    }
    return out;
  }

  function renderExpressionWithCursor(expr, cursorPos) {
    const pos = Math.max(0, Math.min(expr.length, cursorPos));
    const withCursor = expr.slice(0, pos) + CURSOR_CHAR + expr.slice(pos);
    return renderNaturalHtml(withCursor);
  }

  function formatMatrixHtml(mat, formatFn) {
    const rowsHtml = mat
      .map((row) => `<tr>${row.map((v) => `<td>${escapeHtml(formatFn(v))}</td>`).join('')}</tr>`)
      .join('');
    return `<div class="nd-matrix-wrap"><span class="nd-bracket">[</span><table class="nd-matrix">${rowsHtml}</table><span class="nd-bracket">]</span></div>`;
  }

  function formatVectorHtml(vec, formatFn) {
    const rowsHtml = vec.map((v) => `<tr><td>${escapeHtml(formatFn(v))}</td></tr>`).join('');
    return `<div class="nd-matrix-wrap"><span class="nd-bracket">[</span><table class="nd-matrix">${rowsHtml}</table><span class="nd-bracket">]</span></div>`;
  }

  return {
    renderExpressionWithCursor,
    renderNaturalHtml,
    formatMatrixHtml,
    formatVectorHtml
  };
});
