const data = [
  { label: 'Jan', value: 12 },
  { label: 'Feb', value: 20 },
  { label: 'Mar', value: 9 },
  { label: 'Apr', value: 24 },
  { label: 'May', value: 17 },
  { label: 'Jun', value: 28 },
  { label: 'Jul', value: 22 },
];

/* ===== Chart config ===== */
const cfg = {
  margin: { top: 24, right: 20, bottom: 38, left: 44 },
  barGap: 12,
  round: 8,
  yTicks: 5, // number of horizontal gridlines
  maxPaddingFactor: 1.1, // add headroom above max value
};

const svg = document.getElementById('chart');
const tip = document.getElementById('tip');
const wrap = document.getElementById('chartWrap');

function render() {
  const rect = wrap.getBoundingClientRect();
  const width = Math.max(360, rect.width);
  const height = Math.max(260, Math.min(440, rect.width * 0.5));

  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.innerHTML = ''; // clear

  // Title/desc (accessibility)
  const titleId = 'title',
    descId = 'desc';
  const title = el('title', { id: titleId }, 'Monthly values bar chart');
  const desc = el('desc', { id: descId }, `Bars for ${data.length} months`);
  svg.append(title, desc);
  svg.setAttribute('aria-labelledby', `${titleId} ${descId}`);

  const { top, right, bottom, left } = cfg.margin;
  const chartW = width - left - right;
  const chartH = height - top - bottom;

  const maxVal = Math.max(...data.map((d) => d.value)) * cfg.maxPaddingFactor;
  const yScale = (v) => chartH - (v / maxVal) * chartH;
  const xBand = chartW / data.length;

  // Grid + axes groups
  const gGrid = el('g', {
    class: 'grid',
    transform: `translate(${left},${top})`,
  });
  const gAxis = el('g', {
    class: 'axis',
    transform: `translate(${left},${top})`,
  });
  const gBars = el('g', { transform: `translate(${left},${top})` });
  svg.append(gGrid, gBars, gAxis);

  // Horizontal gridlines + y labels
  for (let i = 0; i <= cfg.yTicks; i++) {
    const t = i / cfg.yTicks;
    const y = Math.round(t * chartH);
    const value = Math.round((1 - t) * maxVal);
    const line = el('line', {
      x1: 0,
      y1: y,
      x2: chartW,
      y2: y,
      strokeWidth: 1,
    });
    gGrid.append(line);

    const lbl = el(
      'text',
      { x: -10, y: y + 4, 'text-anchor': 'end' },
      value.toString()
    );
    gAxis.append(lbl);
  }

  // X labels
  data.forEach((d, i) => {
    const x = i * xBand + xBand / 2;
    const lbl = el(
      'text',
      { x, y: chartH + 24, 'text-anchor': 'middle' },
      d.label
    );
    gAxis.append(lbl);
  });

  // Bars
  const barWidth = Math.max(14, xBand - cfg.barGap);
  data.forEach((d, i) => {
    const x = i * xBand + (xBand - barWidth) / 2;
    const y = yScale(d.value);
    const h = chartH - y;

    const r = el('rect', {
      class: 'bar',
      x,
      y,
      width: barWidth,
      height: h,
      rx: cfg.round,
      ry: cfg.round,
      tabindex: 0,
      role: 'img',
      'aria-label': `${d.label}: ${d.value}`,
    });

    // Value labels (on top of bar)
    const labelY = Math.max(14, y + 16);
    const valueText = el(
      'text',
      { class: 'value', x: x + barWidth / 2, y: labelY },
      d.value.toString()
    );

    // Hover/focus tooltips
    const showTip = (clientX, clientY) => {
      tip.textContent = `${d.label}: ${d.value}`;
      tip.classList.add('show');
      // position centered horizontally over bar, slightly above
      const svgBox = wrap.getBoundingClientRect();
      tip.style.left =
        (clientX ?? svgBox.left + left + x + barWidth / 2) + 'px';
      tip.style.top = (clientY ?? svgBox.top + top + y) + 'px';
    };
    const hideTip = () => tip.classList.remove('show');

    r.addEventListener('mousemove', (e) => showTip(e.clientX, e.clientY - 10));
    r.addEventListener('mouseleave', hideTip);
    r.addEventListener('focus', (e) => showTip());
    r.addEventListener('blur', hideTip);
    r.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        showTip();
      }
      if (e.key === 'Escape') hideTip();
    });

    // Enter animation
    r.style.transformOrigin = `${x + barWidth / 2}px ${chartH}px`;
    r.style.transform = 'scaleY(0.001)';
    requestAnimationFrame(() => {
      r.style.transform = 'scaleY(1)';
      r.style.transition = 'transform .35s cubic-bezier(.22,.9,.24,1.12)';
    });

    gBars.append(r, valueText);
  });

  // Axis baseline
  gAxis.append(
    el('path', {
      d: `M0 ${chartH} H ${chartW}`,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-opacity': 0.25,
    })
  );

  function el(tag, attrs = {}, text) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }
}

render();
window.addEventListener('resize', render, { passive: true });
