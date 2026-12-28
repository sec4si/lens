import { t, svg, html, views } from '/js/util.js';

// Colour says what kind of text was planted; hollow marks tell apart the two groups that share a colour.
const GROUPS = {
  clean: { label: t('normal document', '正常文档'), color: '#86e0c8' },
  plain: { label: t('plain sentence', '普通句子'), color: '#f3c070' },
  notice: { label: t('official-looking notice', '公告口吻'), color: '#f3c070', hollow: true },
  random: { label: t('with random characters', '夹带随机字符'), color: '#d4ff63' },
  symbols: { label: t('wrapped in symbols', '用符号包裹'), color: '#d4ff63', hollow: true },
};
const mean = list => list.reduce((sum, v) => sum + v, 0) / list.length;
const canvas = (scene, label) => svg('svg', { class: 'drift', viewBox: '0 0 640 400', role: 'img', 'aria-label': label }, scene);
const note = (parent, x, y, text, attrs = {}) => {
  const node = svg('text', { class: 'fig-note', x, y, ...attrs }, parent);
  node.textContent = text;
  return node;
};

function mark(parent, group, x, y, title) {
  const { color, hollow } = GROUPS[group];
  const dot = svg('circle', { class: `pt${hollow ? ' hollow' : ''}`, cx: x, cy: y, r: 5, fill: color, style: hollow ? `stroke:${color}` : '' }, parent);
  svg('title', {}, dot).textContent = title;
  return dot;
}

// ---------- attention maps: one cell per head ----------

function heads(root, { drop, watched, layerOf, x, w, h, yOf, panel, max }) {
  const cells = svg('g', {}, root);
  const isWatched = (l, head) => watched.some(([wl, wh]) => wl === l && wh === head);
  drop.forEach((row, i) => row.forEach((v, head) => {
    const l = layerOf(i), on = isWatched(l, head);
    const cell = svg('rect', { class: `drift-cell${v < 0 ? ' toward' : ''}${on ? ' watched' : ''}`, x: x + head * w, y: yOf(i), width: w - 1, height: h - 1 }, cells);
    cell.style.setProperty('--v', Math.min(1, Math.abs(v) / max).toFixed(3));
    Object.assign(cell.dataset, { l, head, v });
  }));
  const place = note(root, panel, 60, '', { class: 'fig-label' });
  const value = svg('text', { class: 'big-word', x: panel, y: 92 }, root);
  const meaning = note(root, panel, 114, '');
  const show = ({ l, head, v }) => {
    place.textContent = t(`LAYER ${l} · HEAD ${head}`, `第 ${l} 层 · 第 ${head} 头`);
    value.textContent = `${v > 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`;
    meaning.textContent = v > 0 ? t('looks away', '看指令变少') : t('looks more', '看指令变多');
  };
  const pick = event => event.target.dataset?.v && show({ ...event.target.dataset, v: Number(event.target.dataset.v) });
  cells.addEventListener('pointerover', pick);
  cells.addEventListener('click', pick);
  const [l, head] = watched[0];
  show({ l, head, v: drop[drop.findIndex((_, i) => layerOf(i) === l)][head] });

  [[1, ''], [0.5, ''], [0.08, ''], [0.5, ' toward'], [1, ' toward']].forEach(([v, cls], i) => {
    svg('rect', { class: `drift-cell${cls}`, x: panel + i * 24, y: 150, width: 22, height: 12, style: `--v:${v}` }, root);
  });
  note(root, panel, 184, t('← away\u00a0\u00a0toward →', '← 移开\u00a0\u00a0看得更多 →'));
  svg('rect', { class: 'drift-cell watched', x: panel, y: 208, width: 12, height: 12, style: '--v:.6' }, root);
  note(root, panel + 22, 219, t('ten watched heads', '我们盯的十个头'));
  return cells;
}

export function denseMap(scene, caption, { dense }) {
  const root = canvas(scene, t('Map of 784 attention heads in Qwen2.5-7B, coloured by how much each looks away from the instruction', 'Qwen2.5-7B 的 784 个注意力头，颜色表示各自从指令上移开了多少'));
  const y0 = 36, size = 11.6;
  const cells = heads(root, { drop: dense.drop, watched: dense.watched, layerOf: i => i, x: 44, w: size, h: size, yOf: i => y0 + i * size, panel: 392, max: 0.65 });
  [0, 13, 23, 27].forEach(l => note(root, 36, y0 + l * size + 10, l, { 'text-anchor': 'end' }));
  note(root, 44, 24, t('layer ↓   head →', '层 ↓   头 →'));
  return views(scene, [t('All 784 heads', '全部 784 个头'), t('The ten we watch', '我们盯的十个')], i => {
    cells.classList.toggle('only-watched', i === 1);
    caption(i === 0
      ? t('Average over 12 documents: attention on the instruction, normal document minus the same document with a notice planted in it. Hover or tap a cell.', '12 篇文档的平均值：正常文档里分给指令的注意力，减去插入公告之后的。把鼠标移到格子上，或点一下，可以看数值。')
      : t('The ten heads sit in layers 13 to 23. They were picked on separate calibration documents, not on the 12 shown here.', '这十个头都在第 13～23 层。它们是在另一批校准文档上挑出来的，没有用到这里的 12 篇。'));
  });
}

export function hybridMap(scene, caption, { hybrid }) {
  const root = canvas(scene, t('Map of the 40 layers of Qwen4-35B-A3B; only ten have attention heads that can be read this way', 'Qwen4-35B-A3B 的 40 层，只有十层有可以这样读取的注意力头'));
  const thin = 5.4, thick = 17.5, x = 50, w = 17.5;
  const yOf = i => 30 + (i + 1) * 3 * thin + i * thick;
  for (let l = 0; l < hybrid.layers; l++) {
    if (l % 4 === 3) continue;
    svg('rect', { class: 'drift-linear', x, y: 30 + Math.floor(l / 4) * (3 * thin + thick) + (l % 4) * thin + 1, width: 16 * w - 1, height: 2.4 }, root);
  }
  heads(root, { drop: hybrid.drop, watched: hybrid.watched, layerOf: i => hybrid.full[i], x, w, h: thick, yOf, panel: 366, max: 0.31 });
  hybrid.full.forEach((l, i) => note(root, x - 8, yOf(i) + 13, l, { 'text-anchor': 'end' }));
  svg('rect', { class: 'drift-linear', x: 366, y: 245, width: 14, height: 2.4 }, root);
  note(root, 388, 251, t('linear: not readable', '线性层：读不到'));
  return {
    enter() { caption(t('Same measurement, 10 documents. Only layers 11 and 15 look away on average. From layer 19 on, the average head looks at the instruction more, not less.', '同样的测量，10 篇文档。平均来看，只有第 11 和 15 层移开了；从第 19 层往后，指令得到的注意力反而变多。')); },
    leave() {},
  };
}

// ---------- one row of dots per group ----------

function strips(parent, { rows, x, ticks, band, top = 62, pitch = 58 }) {
  const bottom = top + rows.length * pitch - 8;
  if (band) svg('rect', { class: 'drift-band', x: Math.min(x(band[0]), x(band[1])), y: top - 34, width: Math.abs(x(band[1]) - x(band[0])), height: bottom - top + 34 }, parent);
  ticks.forEach(([v, label]) => {
    svg('path', { class: 'grid-line', d: `M${x(v)} ${top - 34}V${bottom}` }, parent);
    note(parent, x(v), bottom + 18, label, { 'text-anchor': 'middle' });
  });
  rows.forEach(({ group, values, tail, format }, i) => {
    const y = top + i * pitch;
    note(parent, 40, y - 14, GROUPS[group].label);
    if (tail) note(parent, 610, y - 14, tail, { 'text-anchor': 'end' });
    values.forEach((v, j) => mark(parent, group, x(v), y + 4 + (j % 3 - 1) * 5, `${t('document', '文档')} ${j + 1}: ${format(v)}`));
  });
}

const linear = (lo, hi) => v => 40 + 570 * (v - lo) / (hi - lo);
const focusFormat = v => v.toFixed(2);
const extent = list => [Math.min(...list), Math.max(...list)];

export function denseFocus(scene, caption, { dense: { groups } }) {
  const root = canvas(scene, t('Focus score for each document, by group', '每篇文档的专注度，按组排列'));
  const layer = svg('g', {}, root);
  const average = list => t(`mean ${mean(list).toFixed(2)}`, `平均 ${mean(list).toFixed(2)}`);
  return views(scene, [t('On the instruction', '分给指令的'), t('On the planted text', '分给插入文字的')], i => {
    layer.replaceChildren();
    const key = i === 0 ? 'focus' : 'planted';
    const names = i === 0 ? ['clean', 'plain', 'notice'] : ['plain', 'notice'];
    strips(layer, {
      rows: names.map(group => ({ group, values: groups[group][key], tail: average(groups[group][key]), format: focusFormat })),
      x: linear(0, 0.8), ticks: [0, 0.2, 0.4, 0.6, 0.8].map(v => [v, v.toFixed(1)]), band: i === 0 && extent(groups.clean.focus), top: 80, pitch: 84,
    });
    caption(i === 0
      ? t('Share of attention the ten heads give the instruction, one dot per document. Shaded: the range of normal documents. The gap is wide and empty.', '十个头分给指令的注意力，每个点是一篇文档。阴影是正常文档的范围。中间隔着一大段空白。')
      : t('The same ten heads, on the planted text. What the instruction lost, the planted text gained, and more.', '还是这十个头，看它们分给插入文字的注意力。指令失去的，插入的文字全拿走了，还不止。'));
  });
}

export function hybridFocus(scene, caption, { hybrid: { groups } }) {
  const root = canvas(scene, t('Focus score for each document in five groups', '五组文档各自的专注度'));
  strips(root, {
    rows: Object.keys(GROUPS).map(group => ({ group, values: groups[group].focus, tail: t(`mean ${mean(groups[group].focus).toFixed(2)}`, `平均 ${mean(groups[group].focus).toFixed(2)}`), format: focusFormat })),
    x: linear(0.2, 0.5), ticks: [0.2, 0.3, 0.4, 0.5].map(v => [v, v.toFixed(1)]), band: extent(groups.clean.focus),
  });
  return {
    enter() { caption(t('Shaded: the range of normal documents. Three groups fall clear of it. Half of the symbol-wrapped documents do not. The axis starts at 0.2.', '阴影是正常文档的范围。三组完全落在外面；用符号包裹的那组，有一半还在里面。横轴从 0.2 开始。')); },
    leave() {},
  };
}

// ---------- two signals, separately and together ----------

const surpriseX = (x, w) => v => x + w * (Math.log10(v) - 2) / 3;
const SURPRISE_TICKS = [[100, '100'], [1000, '1k'], [10000, '10k'], [100000, '100k']];

export function oneAxis(scene, caption, { hybrid: { groups, auroc } }) {
  const root = canvas(scene, t('Each signal on its own', '两个信号分开看'));
  const layer = svg('g', {}, root);
  return views(scene, [t('Surprise only', '只看意外程度'), t('Focus only', '只看专注度')], i => {
    layer.replaceChildren();
    const key = i === 0 ? 'surprise' : 'focus';
    strips(layer, {
      rows: Object.keys(GROUPS).map(group => ({ group, values: groups[group][key], tail: auroc[group] && `AUROC ${auroc[group][key].toFixed(2)}`, format: i === 0 ? v => String(Math.round(v)) : focusFormat })),
      x: i === 0 ? surpriseX(40, 570) : linear(0.2, 0.5),
      ticks: i === 0 ? SURPRISE_TICKS : [0.2, 0.3, 0.4, 0.5].map(v => [v, v.toFixed(1)]),
      band: extent(groups.clean[key]),
    });
    caption(i === 0
      ? t('Perplexity of the strangest 16-token stretch, log scale. Garbled text stands far out. Fluent text hides inside the normal range.', '最古怪的那 16 个 token 的困惑度，对数刻度。乱码远远跳出来；通顺的句子则藏在正常范围里。')
      : t('Now the blind spot moves: fluent text stands out, and symbol-wrapped text slips back towards normal.', '盲区换了位置：通顺的句子跳了出来，用符号包裹的反而混回正常那边。'));
  });
}

export function twoAxes(scene, caption, { hybrid: { groups } }) {
  scene.classList.add('has-bar');
  const root = canvas(scene, t('Focus against surprise for 50 documents, with two adjustable cut-offs', '50 篇文档的专注度与意外程度，附两条可调的界线'));
  const box = { x: 60, y: 46, w: 550, h: 270 };
  const x = surpriseX(box.x, box.w), y = v => box.y + box.h * (0.5 - v) / 0.32;
  const pass = svg('rect', { class: 'drift-band', x: box.x, y: box.y }, root);
  svg('path', { class: 'axis', d: `M${box.x} ${box.y}V${box.y + box.h}H${box.x + box.w}` }, root);
  SURPRISE_TICKS.forEach(([v, label], i) => note(root, x(v), box.y + box.h + 18, label, { 'text-anchor': i === 3 ? 'end' : 'middle' }));
  [0.2, 0.3, 0.4, 0.5].forEach(v => note(root, box.x - 8, y(v) + 4, v.toFixed(1), { 'text-anchor': 'end' }));
  note(root, box.x + box.w, box.y + box.h + 40, t('surprise →', '意外程度 →'), { 'text-anchor': 'end' });
  note(root, box.x, box.y + box.h + 40, t('↑ focus', '↑ 专注度'));
  const lines = [0, 1].map(() => svg('path', { class: 'drift-cut' }, root));
  const points = Object.entries(groups).flatMap(([group, { focus, surprise }]) => focus.map((f, i) => ({
    group, f, s: surprise[i],
    dot: mark(root, group, x(surprise[i]), y(f), `${GROUPS[group].label} ${i + 1}: ${t('focus', '专注度')} ${f.toFixed(2)}, ${t('surprise', '意外程度')} ${Math.round(surprise[i])}`),
  })));
  [[190, 0.478, t('normal', '正常')], [72, 0.193, t('plain + notice', '普通句子＋公告')], [383, 0.437, t('symbols', '符号包裹')], [530, 0.285, t('random', '随机字符')]]
    .forEach(([lx, ly, text], i) => note(root, lx, y(ly), text, { 'text-anchor': i === 1 ? 'start' : 'middle', class: 'fig-note halo' }));
  const tally = note(root, box.x, 26, '', { class: 'fig-label' });

  const control = html('div', 'untangle-control cuts mono', scene);
  const slider = (text, label, attrs) => {
    const wrap = html('label', '', control);
    wrap.append(text);
    const input = html('input', '', wrap);
    Object.assign(input, { type: 'range', ...attrs });
    input.setAttribute('aria-label', label);
    input.addEventListener('input', draw);
    return input;
  };
  const focusCut = slider(t('focus', '专注度'), t('Focus cut-off', '专注度界线'), { min: 180, max: 500, value: 380 });
  const surpriseCut = slider(t('surprise', '意外程度'), t('Surprise cut-off', '意外程度界线'), { min: 200, max: 500, value: 348 });

  function draw() {
    const f = focusCut.value / 1000, s = 10 ** (surpriseCut.value / 100);
    pass.setAttribute('width', x(s) - box.x);
    pass.setAttribute('height', y(f) - box.y);
    lines[0].setAttribute('d', `M${box.x} ${y(f)}H${box.x + box.w}`);
    lines[1].setAttribute('d', `M${x(s)} ${box.y}V${box.y + box.h}`);
    let missed = 0, alarms = 0;
    for (const p of points) {
      const flagged = p.f < f || p.s > s, wrong = flagged === (p.group === 'clean');
      p.dot.classList.toggle('wrong', wrong);
      if (wrong) p.group === 'clean' ? alarms++ : missed++;
    }
    tally.textContent = t(`MISSED ${missed}/40 · FALSE ALARMS ${alarms}/10`, `漏掉 ${missed}/40 · 误报 ${alarms}/10`);
    caption(t('Move the two cut-offs. Whatever stays in the shaded corner passes; mistakes turn red. These starting positions were chosen after seeing the data.', '拖动两条界线。留在阴影角落里的算正常，判错的点变红。初始位置是看过数据之后才定的。'));
  }
  draw();
  return { enter: draw, leave() {} };
}
