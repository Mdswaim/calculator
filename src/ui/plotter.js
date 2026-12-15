(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CasioUI = root.CasioUI || {};
    Object.assign(root.CasioUI, factory());
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function niceStep(range, targetTicks = 6) {
    if (!Number.isFinite(range) || range <= 0) return 1;
    const raw = range / targetTicks;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    let nice = 1;
    if (norm > 5) nice = 10;
    else if (norm > 2) nice = 5;
    else if (norm > 1) nice = 2;
    return nice * mag;
  }

  function renderPlot(container, opts = {}) {
    if (!container) return;
    const {
      series = [],      // [{ label, color, fn, points }]
      scatter = [],     // [{ x, y }]
      roots = [],       // [x1, x2, ...]
      intervals = null, // [{ left, right, leftClosed, rightClosed }]
      xMin: optXMin,
      xMax: optXMax,
      title = 'Interactive Graph'
    } = opts;

    const W = 420;
    const H = 250;
    const pad = { l: 42, r: 16, t: 22, b: 30 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;

    let xMin = Number.isFinite(optXMin) ? optXMin : -10;
    let xMax = Number.isFinite(optXMax) ? optXMax : 10;

    if (scatter.length > 0 && !Number.isFinite(optXMin)) {
      const xs = scatter.map((p) => p.x);
      const lo = Math.min(...xs), hi = Math.max(...xs);
      const span = Math.max(1, hi - lo);
      xMin = lo - span * 0.2;
      xMax = hi + span * 0.2;
    } else if (roots.length > 0 && !Number.isFinite(optXMin)) {
      const lo = Math.min(...roots, -2), hi = Math.max(...roots, 2);
      const span = Math.max(2, hi - lo);
      xMin = lo - span * 0.35;
      xMax = hi + span * 0.35;
    }
    if (xMax <= xMin) { xMin -= 5; xMax += 5; }

    // Sample functions to find Y bounds
    const sampledSeries = series.map((s) => {
      const pts = [];
      if (s.points) {
        for (const p of s.points) pts.push(p);
      } else if (s.fn) {
        const N = 160;
        for (let i = 0; i <= N; i++) {
          const x = xMin + (i / N) * (xMax - xMin);
          try {
            const y = s.fn(x);
            if (Number.isFinite(y) && Math.abs(y) < 1e6) pts.push({ x, y });
            else pts.push({ x, y: null });
          } catch {
            pts.push({ x, y: null });
          }
        }
      }
      return { ...s, pts };
    });

    const allYs = [];
    for (const s of sampledSeries) {
      for (const p of s.pts) if (p.y !== null && Number.isFinite(p.y)) allYs.push(p.y);
    }
    for (const p of scatter) if (Number.isFinite(p.y)) allYs.push(p.y);

    let yMin = -5, yMax = 5;
    if (allYs.length > 0) {
      allYs.sort((a, b) => a - b);
      // Trim extreme asymptote outliers
      const lo = allYs[Math.floor(allYs.length * 0.03)];
      const hi = allYs[Math.ceil(allYs.length * 0.97) - 1];
      const span = Math.max(1e-3, hi - lo);
      yMin = lo - span * 0.18;
      yMax = hi + span * 0.18;
    }
    if (yMin > 0 && yMin < (yMax - yMin) * 0.5) yMin = 0;
    if (yMax < 0 && -yMax < (yMax - yMin) * 0.5) yMax = 0;
    if (yMax <= yMin) { yMin -= 2; yMax += 2; }

    const toPxX = (x) => pad.l + ((x - xMin) / (xMax - xMin)) * pw;
    const toPxY = (y) => pad.t + ph - ((y - yMin) / (yMax - yMin)) * ph;

    // Gridlines
    const xStep = niceStep(xMax - xMin, 6);
    const yStep = niceStep(yMax - yMin, 5);
    let gridSvg = '';
    const xStart = Math.ceil(xMin / xStep) * xStep;
    for (let x = xStart; x <= xMax + 1e-9; x += xStep) {
      const px = toPxX(x);
      gridSvg += `<line x1="${px.toFixed(1)}" y1="${pad.t}" x2="${px.toFixed(1)}" y2="${H - pad.b}" class="plot-grid"/>`;
      gridSvg += `<text x="${px.toFixed(1)}" y="${H - 10}" class="plot-tick" text-anchor="middle">${Number(x.toPrecision(3))}</text>`;
    }
    const yStart = Math.ceil(yMin / yStep) * yStep;
    for (let y = yStart; y <= yMax + 1e-9; y += yStep) {
      const py = toPxY(y);
      gridSvg += `<line x1="${pad.l}" y1="${py.toFixed(1)}" x2="${W - pad.r}" y2="${py.toFixed(1)}" class="plot-grid"/>`;
      gridSvg += `<text x="${pad.l - 6}" y="${(py + 3).toFixed(1)}" class="plot-tick" text-anchor="end">${Number(y.toPrecision(3))}</text>`;
    }

    // Axes (x=0, y=0)
    let axesSvg = '';
    if (yMin <= 0 && yMax >= 0) {
      const y0 = toPxY(0);
      axesSvg += `<line x1="${pad.l}" y1="${y0.toFixed(1)}" x2="${W - pad.r}" y2="${y0.toFixed(1)}" class="plot-axis"/>`;
    }
    if (xMin <= 0 && xMax >= 0) {
      const x0 = toPxX(0);
      axesSvg += `<line x1="${x0.toFixed(1)}" y1="${pad.t}" x2="${x0.toFixed(1)}" y2="${H - pad.b}" class="plot-axis"/>`;
    }

    // Inequality interval shading
    let intervalSvg = '';
    if (intervals && intervals.length > 0) {
      for (const iv of intervals) {
        const a = Math.max(xMin, iv.left === -Infinity ? xMin : iv.left);
        const b = Math.min(xMax, iv.right === Infinity ? xMax : iv.right);
        const pxA = toPxX(a);
        const pxB = toPxX(b);
        const w = Math.max(2, pxB - pxA);
        intervalSvg += `<rect x="${pxA.toFixed(1)}" y="${pad.t}" width="${w.toFixed(1)}" height="${ph}" fill="rgba(56, 189, 248, 0.16)"/>`;
        if (yMin <= 0 && yMax >= 0) {
          const y0 = toPxY(0);
          intervalSvg += `<line x1="${pxA.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${pxB.toFixed(1)}" y2="${y0.toFixed(1)}" stroke="#38bdf8" stroke-width="4"/>`;
        }
      }
    }

    // Curves
    let pathsSvg = '';
    for (const s of sampledSeries) {
      let d = '';
      let penDown = false;
      for (const p of s.pts) {
        if (p.y === null || !Number.isFinite(p.y) || p.y < yMin - (yMax - yMin) * 2 || p.y > yMax + (yMax - yMin) * 2) {
          penDown = false;
          continue;
        }
        const px = toPxX(p.x);
        const py = toPxY(p.y);
        d += `${penDown ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)} `;
        penDown = true;
      }
      if (d) {
        pathsSvg += `<path d="${d}" fill="none" stroke="${s.color || '#38bdf8'}" stroke-width="2.2" stroke-linecap="round"/>`;
      }
    }

    // Scatter points
    let scatterSvg = '';
    for (const p of scatter) {
      scatterSvg += `<circle cx="${toPxX(p.x).toFixed(1)}" cy="${toPxY(p.y).toFixed(1)}" r="4" fill="#f5c451" stroke="#0f172a" stroke-width="1.2"/>`;
    }

    // Root markers
    let rootsSvg = '';
    if (yMin <= 0 && yMax >= 0) {
      const y0 = toPxY(0);
      for (const r of roots) {
        if (r >= xMin && r <= xMax) {
          const px = toPxX(r);
          rootsSvg += `<circle cx="${px.toFixed(1)}" cy="${y0.toFixed(1)}" r="4.2" fill="#ff5c8a" stroke="#fff" stroke-width="1.2"/>`;
        }
      }
    }

    const legendHtml = series
      .filter((s) => s.label)
      .map((s) => `<span class="plot-legend-item"><span class="plot-dot" style="background:${s.color || '#38bdf8'}"></span>${s.label}</span>`)
      .join('');

    container.innerHTML = `
      <div class="plot-header">
        <span class="plot-title">${title}</span>
        <div class="plot-legend">${legendHtml}</div>
      </div>
      <svg viewBox="0 0 ${W} ${H}" class="plot-svg" role="img" aria-label="${title}">
        <defs>
          <clipPath id="plot-clip">
            <rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}"/>
          </clipPath>
        </defs>
        ${gridSvg}
        ${axesSvg}
        <g clip-path="url(#plot-clip)">
          ${intervalSvg}
          ${pathsSvg}
          ${scatterSvg}
          ${rootsSvg}
        </g>
        <rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>
      </svg>
    `;
  }

  return { renderPlot };
});
