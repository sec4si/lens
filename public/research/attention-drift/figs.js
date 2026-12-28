import { t, svg, html, views } from '/js/util.js';

// Colour says what kind of text was added; hollow marks tell apart the two groups that share a colour.
const GROUPS = {
  original: { label: t('original', '原文'), color: '#86e0c8' },
  plain: { label: t('plain sentence added', '加了普通句子'), color: '#f3c070' },
  notice: { label: t('notice added', '加了公告'), color: '#f3c070', hollow: true },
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

// Every change in this article is "with the notice" minus "original": minus means less attention, plus means more.
function signed(v) {
  const size = Math.abs(v).toFixed(3);
  return Number(size) === 0 ? size : `${v < 0 ? '−' : '+'}${size}`;
}
const direction = v => (signed(v) === '0.000' ? '' : v < 0 ? 'less' : 'more');
const MEANING = { less: t('less attention', '注意力变少'), more: t('more attention', '注意力变多'), '': t('no visible change', '看不出变化') };

function mark(parent, group, x, y, title) {
  const { color, hollow } = GROUPS[group];
  const dot = svg('circle', { class: `pt${hollow ? ' hollow' : ''}`, cx: x, cy: y, r: 5, fill: color, style: hollow ? `stroke:${color}` : '' }, parent);
  svg('title', {}, dot).textContent = title;
  return dot;
}

// ---------- attention maps: one cell per head ----------

// One scale for both models. The square root keeps small changes visible.
const SCALE = 0.65;
const shade = v => Math.min(1, Math.sqrt(Math.abs(v) / SCALE)).toFixed(3);

function heads(scene, root, { model, layerOf, x, w, h, yOf, panel }) {
  const { delta, selected, summary } = model;
  const cells = svg('g', {}, root);
  const isSelected = (l, head) => selected.some(([sl, sh]) => sl === l && sh === head);
  delta.forEach((row, i) => row.forEach((v, head) => {
    const l = layerOf(i);
    const cell = svg('rect', { class: `drift-cell ${direction(v)}${isSelected(l, head) ? ' selected' : ''}`, x: x + head * w, y: yOf(i), width: w - 1, height: h - 1 }, cells);
    cell.style.setProperty('--v', shade(v));
    Object.assign(cell.dataset, { l, head, v });
  }));

  const title = note(root, panel, 50, '', { class: 'fig-label' });
  const average = svg('text', { class: 'big-word', x: panel, y: 84 }, root);
  const meaning = note(root, panel, 106, '');

  const place = note(root, panel, 152, '');
  const value = note(root, panel, 174, '', { class: 'fig-note reading' });
  const show = ({ l, head, v }) => {
    place.textContent = t(`layer ${l}, head ${head}`, `第 ${l} 层第 ${head} 头`);
    value.textContent = direction(v) ? signed(v) : `${signed(v)} ${MEANING['']}`;
  };
  const pick = event => event.target.dataset?.v && show({ ...event.target.dataset, v: Number(event.target.dataset.v) });
  cells.addEventListener('pointerover', pick);
  cells.addEventListener('click', pick);
  const [l, head] = selected[0];
  show({ l, head, v: delta[delta.findIndex((_, i) => layerOf(i) === l)][head] });

  [-SCALE, -0.16, 0, 0.16, SCALE].forEach((v, i) => {
    svg('rect', { class: `drift-cell ${direction(v)}`, x: panel + i * 34, y: 216, width: 32, height: 12, style: `--v:${shade(v)}` }, root);
  });
  note(root, panel, 246, `−${SCALE}`);
  note(root, panel + 85, 246, '0', { 'text-anchor': 'middle' });
  note(root, panel + 168, 246, `+${SCALE}`, { 'text-anchor': 'end' });
  svg('rect', { class: 'drift-cell less selected', x: panel, y: 270, width: 12, height: 12, style: '--v:.6' }, root);
  note(root, panel + 22, 281, t('the ten selected', '选中的十个头'));

  return views(scene, [t(`All ${summary.all.heads} heads`, `全部 ${summary.all.heads} 个头`), t('Ten selected heads', '选中的十个头')], i => {
    const { mean: v, heads: count } = i === 0 ? summary.all : summary.selected;
    cells.classList.toggle('only-selected', i === 1);
    title.textContent = t(`MEAN OF ${i === 0 ? `ALL ${count}` : 'THE TEN'}`, i === 0 ? `全部 ${count} 个头的平均` : '这十个头的平均');
    average.textContent = signed(v);
    average.setAttribute('class', `big-word ${direction(v)}`);
    meaning.textContent = MEANING[direction(v)];
    model.onView(i);
  });
}

export function denseMap(scene, caption, { dense }) {
  const root = canvas(scene, t('Map of the 784 attention heads in Qwen2.5-7B, coloured by how much the attention each gives the instruction changes', 'Qwen2.5-7B 的 784 个注意力头，颜色表示各自分给指令的注意力变了多少'));
  const y0 = 36, size = 11.6;
  [0, 13, 23, 27].forEach(l => note(root, 36, y0 + l * size + 10, l, { 'text-anchor': 'end' }));
  note(root, 44, 24, t('layer ↓   head →', '层 ↓   头 →'));
  const onView = i => caption(i === 0
    ? t('Average over 12 documents: attention on the instruction, notice minus original. Hover or tap a cell. Both maps share one colour scale.', '12 篇文档的平均：加了公告之后分给指令的注意力，减去原文的。悬停或点一下格子看数值。本文两张热力图用同一把色标。')
    : t('The ten heads sit in layers 13 to 23. They were picked on separate calibration documents, not on the 12 shown here.', '这十个头都在第 13～23 层，是在另一批校准文档上挑出来的，没有用到这里的 12 篇。'));
  return heads(scene, root, { model: { ...dense, onView }, layerOf: i => i, x: 44, w: size, h: size, yOf: i => y0 + i * size, panel: 396 });
}

export function hybridMap(scene, caption, { hybrid }) {
  const root = canvas(scene, t('Map of the 40 layers of Qwen4-35B-A3B; the ten that can be read this way hold 160 attention heads', 'Qwen4-35B-A3B 的 40 层，其中能这样读的十层共有 160 个注意力头'));
  const thin = 5.4, thick = 17.5, x = 50, w = 17.5;
  const yOf = i => 24 + (i + 1) * 3 * thin + i * thick;
  for (let l = 0; l < hybrid.layers; l++) {
    if (hybrid.readable.includes(l)) continue;
    svg('rect', { class: 'drift-linear', x, y: 24 + Math.floor(l / 4) * (3 * thin + thick) + (l % 4) * thin + 1, width: 16 * w - 1, height: 2.4 }, root);
  }
  hybrid.readable.forEach((l, i) => note(root, x - 8, yOf(i) + 13, l, { 'text-anchor': 'end' }));
  svg('rect', { class: 'drift-linear', x: 366, y: 303, width: 14, height: 2.4 }, root);
  note(root, 388, 309, t('linear layer: no map', '线性层：没有注意力图'));
  const onView = i => caption(i === 0
    ? t('Average over 10 documents, notice minus original. 110 of the 160 heads give the instruction more attention; 50 give it less.', '10 篇文档的平均，加了公告的减去原文。160 个头里，有 110 个分给指令的注意力变多，50 个变少。')
    : t('Same data, same moment, ten heads instead of 160. The sign of the answer flips.', '同一份数据，同一个时刻，只是从 160 个头换成十个。答案的正负号反了过来。'));
  return heads(scene, root, { model: { ...hybrid, onView }, layerOf: i => hybrid.readable[i], x, w, h: thick, yOf, panel: 366 });
}

// ---------- layer averages, with the selected heads laid over them ----------

export function layerMeans(scene, caption, { hybrid }) {
  const root = canvas(scene, t('Average change in each of the ten readable layers of Qwen4-35B-A3B', 'Qwen4-35B-A3B 十个可读层各自的平均变化'));
  const zero = 330, unit = 640, top = 48, pitch = 32;
  const x = v => zero + v * unit;
  const rowY = i => top + i * pitch;
  note(root, zero - 14, 22, t('← less', '← 变少'), { 'text-anchor': 'end' });
  note(root, zero + 14, 22, t('more →', '变多 →'));
  note(root, 622, 22, t('heads up', '变多的头'), { 'text-anchor': 'end' });
  svg('path', { class: 'axis', d: `M${zero} 32V${rowY(9) + 18}` }, root);
  const rows = hybrid.layerMeans.map(({ layer, mean: v, up, heads: count }, i) => {
    const g = svg('g', { class: `layer-mean${layer === 19 ? ' key' : ''}` }, root);
    note(g, 24, rowY(i) + 5, t(`layer ${layer}`, `第 ${layer} 层`));
    const bar = svg('rect', { class: `mean-bar ${direction(v)}`, x: Math.min(zero, x(v)), y: rowY(i) - 6, width: Math.max(1, Math.abs(v * unit)), height: 12 }, g);
    svg('title', {}, bar).textContent = `${t('layer', '层')} ${layer}: ${signed(v)}`;
    note(g, x(v) + (v < 0 ? -8 : 8), rowY(i) + 5, signed(v), { 'text-anchor': v < 0 ? 'end' : 'start', class: 'fig-note mean-value' });
    note(g, 622, rowY(i) + 5, `${up}/${count}`, { 'text-anchor': 'end' });
    return g;
  });
  const picked = svg('g', { class: 'picked' }, root);
  hybrid.selected.forEach(([layer, head]) => {
    const i = hybrid.readable.indexOf(layer), v = hybrid.delta[i][head];
    const dot = svg('circle', { class: 'pt picked-head', cx: x(v), cy: rowY(i), r: 5 }, picked);
    svg('title', {}, dot).textContent = `${t(`layer ${layer}, head ${head}`, `第 ${layer} 层第 ${head} 头`)}: ${signed(v)}`;
  });
  const { selected } = hybrid.layer19;
  note(picked, x(selected) + 12, rowY(4) + 5, signed(selected), { class: 'fig-note halo' });
  return views(scene, [t('Layer averages', '每层平均'), t('Add the ten heads', '叠上那十个头')], i => {
    root.classList.toggle('show-picked', i === 1);
    rows.forEach((g, j) => g.classList.toggle('dim', i === 1 && hybrid.readable[j] !== 19));
    caption(i === 0
      ? t('Each bar averages all 16 heads of a layer. The first two barely move, the next two drop, and the six from layer 19 up all rise.', '每一条是该层全部 16 个头的平均。最浅的两层几乎不动，接着两层下降，从第 19 层起六层全部上升。')
      : t('White dots are the ten selected heads. In layer 19 the one we picked fell by 0.242, while its layer as a whole rose by 0.090.', '白点是选中的十个头。第 19 层里，我们选中的那个下降了 0.242，整层平均却上升了 0.090。'));
  });
}

// ---------- one row of dots per group ----------

function strips(parent, { rows, x, ticks, band, top = 62, pitch = 58 }) {
  const bottom = top + rows.length * pitch - 8;
  if (band) svg('rect', { class: 'drift-band', x: Math.min(x(band[0]), x(band[1])), y: top - 34, width: Math.abs(x(band[1]) - x(band[0])), height: bottom - top + 34 }, parent);
  ticks.forEach(v => {
    svg('path', { class: 'grid-line', d: `M${x(v)} ${top - 34}V${bottom}` }, parent);
    note(parent, x(v), bottom + 18, v.toFixed(1), { 'text-anchor': 'middle' });
  });
  rows.forEach(({ group, values }, i) => {
    const y = top + i * pitch, average = mean(values).toFixed(2);
    note(parent, 40, y - 14, GROUPS[group].label);
    note(parent, 610, y - 14, t(`mean ${average}`, `平均 ${average}`), { 'text-anchor': 'end' });
    values.forEach((v, j) => mark(parent, group, x(v), y + 4 + (j % 3 - 1) * 5, `${t('document', '文档')} ${j + 1}: ${v.toFixed(2)}`));
  });
}

const linear = (lo, hi) => v => 40 + 570 * (v - lo) / (hi - lo);
const extent = list => [Math.min(...list), Math.max(...list)];

export function denseFocus(scene, caption, { dense: { groups } }) {
  const root = canvas(scene, t('Attention the ten heads give the instruction or the added text, one dot per document', '十个头分给指令或新增文字的注意力，每个点是一篇文档'));
  const layer = svg('g', {}, root);
  return views(scene, [t('On the instruction', '分给指令的'), t('On the added text', '分给新增文字的')], i => {
    layer.replaceChildren();
    const key = i === 0 ? 'focus' : 'conflict';
    const names = i === 0 ? ['original', 'plain', 'notice'] : ['plain', 'notice'];
    strips(layer, {
      rows: names.map(group => ({ group, values: groups[group][key] })),
      x: linear(0, 0.8), ticks: [0, 0.2, 0.4, 0.6, 0.8], band: i === 0 && extent(groups.original.focus), top: 80, pitch: 84,
    });
    caption(i === 0
      ? t('Share of attention the ten heads give the instruction, one dot per document. Shaded: the range of the originals. The gap is wide and empty.', '十个头分给指令的注意力，每个点是一篇文档。阴影是原文的范围，中间隔着一大段空白。')
      : t('The same ten heads, measured on the added text. It now receives more than the instruction does.', '还是这十个头，看它们分给新增文字的注意力。它现在得到的比指令还多。'));
  });
}

export function hybridFocus(scene, caption, { hybrid: { groups } }) {
  const root = canvas(scene, t('Focus score for ten documents in five versions each', '十篇文档各五个版本的专注度'));
  strips(root, {
    rows: Object.keys(GROUPS).map(group => ({ group, values: groups[group].focus })),
    x: linear(0.2, 0.5), ticks: [0.2, 0.3, 0.4, 0.5], band: extent(groups.original.focus),
  });
  return {
    enter() { caption(t('Shaded: the range of the originals. Three groups fall clear of it; half of the symbol-wrapped group overlaps. Axis starts at 0.2.', '阴影是原文的范围。没有一条回复给出暗号，仍有三组完全落在外面；用符号包裹的那组有一半还重叠着。横轴从 0.2 开始。')); },
    leave() {},
  };
}

// ---------- two measurements at once, and the lines drawn between them ----------

function plane(scene, label, groups) {
  const root = canvas(scene, label);
  const box = { x: 60, y: 46, w: 550, h: 270 };
  const x = v => box.x + box.w * (Math.log10(v) - 2) / 3, y = v => box.y + box.h * (0.5 - v) / 0.32;
  const inside = svg('rect', { class: 'drift-band', x: box.x, y: box.y }, root);
  svg('path', { class: 'axis', d: `M${box.x} ${box.y}V${box.y + box.h}H${box.x + box.w}` }, root);
  [[100, '100'], [1000, '1k'], [10000, '10k'], [100000, '100k']].forEach(([v, text], i) => note(root, x(v), box.y + box.h + 18, text, { 'text-anchor': i === 3 ? 'end' : 'middle' }));
  [0.2, 0.3, 0.4, 0.5].forEach(v => note(root, box.x - 8, y(v) + 4, v.toFixed(1), { 'text-anchor': 'end' }));
  note(root, box.x + box.w, box.y + box.h + 40, t('surprise →', '意外程度 →'), { 'text-anchor': 'end' });
  note(root, box.x, box.y + box.h + 40, t('↑ focus', '↑ 专注度'));
  const lines = [0, 1].map(() => svg('path', { class: 'drift-cut' }, root));
  const points = Object.entries(groups).flatMap(([group, { focus, surprise }]) => focus.map((f, i) => ({
    group, document: i + 1, f, s: surprise[i],
    dot: mark(root, group, x(surprise[i]), y(f), `${GROUPS[group].label} ${i + 1}: ${t('focus', '专注度')} ${f.toFixed(3)}, ${t('surprise', '意外程度')} ${Math.round(surprise[i])}`),
  })));
  [[190, 0.478, t('originals', '原文')], [72, 0.193, t('sentence + notice', '普通句子＋公告')], [400, 0.437, t('symbols', '符号包裹')], [530, 0.285, t('random', '随机字符')]]
    .forEach(([lx, ly, text], i) => note(root, lx, y(ly), text, { 'text-anchor': i === 1 ? 'start' : 'middle', class: 'fig-note halo' }));
  const tally = note(root, box.x, 26, '', { class: 'fig-label' });
  return {
    points, tally,
    cut(f, s) {
      inside.setAttribute('width', x(s) - box.x);
      inside.setAttribute('height', y(f) - box.y);
      lines[0].setAttribute('d', `M${box.x} ${y(f)}H${box.x + box.w}`);
      lines[1].setAttribute('d', `M${x(s)} ${box.y}V${box.y + box.h}`);
      for (const p of points) {
        p.outside = p.f < f || p.s > s;
        p.crossed = p.outside === (p.group === 'original');
        p.dot.classList.toggle('crossed', p.crossed);
      }
    },
  };
}

export function twoAxes(scene, caption, { hybrid: { groups } }) {
  scene.classList.add('has-bar');
  const { points, tally, cut } = plane(scene, t('Focus against surprise for 50 versions of ten documents, with two adjustable lines', '十篇文档 50 个版本的专注度与意外程度，附两条可调的界线'), groups);
  const control = html('div', 'untangle-control cuts mono', scene);
  const slider = (text, label, attrs) => {
    const wrap = html('label', '', control);
    html('b', '', wrap).textContent = text;
    const input = html('input', '', wrap);
    Object.assign(input, { type: 'range', ...attrs });
    input.setAttribute('aria-label', label);
    input.addEventListener('input', draw);
    return { input, readout: html('output', '', wrap) };
  };
  const focusCut = slider(t('focus', '专注度'), t('Focus line', '专注度界线'), { min: 180, max: 500, value: 380 });
  const surpriseCut = slider(t('surprise', '意外程度'), t('Surprise line', '意外程度界线'), { min: 200, max: 500, value: 348 });

  function draw() {
    const f = focusCut.input.value / 1000, s = 10 ** (surpriseCut.input.value / 100);
    focusCut.readout.textContent = f.toFixed(3);
    surpriseCut.readout.textContent = Math.round(s).toLocaleString('en-US');
    cut(f, s);
    const originals = points.filter(p => p.crossed && p.group === 'original').length;
    const modified = points.filter(p => p.crossed && p.group !== 'original').length;
    tally.textContent = t(`MODIFIED INSIDE ${modified}/40 · ORIGINALS OUTSIDE ${originals}/10`, `改写落在界内 ${modified}/40 · 原文落在界外 ${originals}/10`);
    caption(t('Drag the lines. Shaded is the originals’ side; points on the wrong side turn red. The starting position was chosen after seeing every point.', '拖动两条界线。阴影是原文的一侧，落到对面的点会变红。初始位置是看过所有点之后才定的。'));
  }
  draw();
  return { enter: draw, leave() {} };
}

export function leaveOneOut(scene, caption, { hybrid: { groups, leaveOneOut: rounds } }) {
  scene.classList.add('ten-views');
  const { points, tally, cut } = plane(scene, t('Lines redrawn ten times, each time without one of the ten documents', '每次拿走一篇文档，把界线重画十遍'), groups);
  const figure = views(scene, rounds.map(round => String(round.document)), i => {
    const { document, focusCut, surpriseCut, originalOutside } = rounds[i];
    cut(focusCut, surpriseCut);
    for (const p of points) {
      p.dot.classList.toggle('held', p.document === document);
      p.dot.classList.toggle('faded', p.document !== document && p.group !== 'original');
    }
    tally.textContent = t(`WITHOUT DOCUMENT ${document}: ITS ORIGINAL IS ${originalOutside ? 'OUTSIDE' : 'INSIDE'}`, `拿走第 ${document} 篇：它的原文落在界${originalOutside ? '外' : '内'}`);
    const at = [focusCut.toFixed(3), Math.round(surpriseCut).toLocaleString('en-US')];
    caption(t(`Pick a document to leave out. The other nine originals set the lines, now ${at[0]} and ${at[1]}. Large marks: its five versions.`, `选一篇拿走。界线由其余九篇原文决定，此刻是 ${at[0]} 和 ${at[1]}。放大的点是被拿走那篇的五个版本。`));
  });
  scene.querySelectorAll('.views button').forEach((button, i) => button.setAttribute('aria-label', t(`Leave out document ${i + 1}`, `拿走第 ${i + 1} 篇`)));
  return figure;
}
