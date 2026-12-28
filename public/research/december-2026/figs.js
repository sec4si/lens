import { t, html } from '/js/util.js';

// All four figures are schematics or maps of the literature. Nothing here is measured from a model.

const SOURCES = {
  openai: 'https://openai.com/safety-alignment/cot-monitorability-model-lifecycle/',
  aisi: 'https://www.aisi.gov.uk/blog/how-ai-systems-are-becoming-harder-to-monitor',
  agenda: 'https://transformer-circuits.pub/2026/priorities-update/index.html',
  science: 'https://interpscience.github.io/',
  nanda: 'https://www.theguardian.com/commentisfree/2026/dec/18/google-deepmind-ai-development',
  control: 'https://alignment.anthropic.com/reports/working-around-monitors-with-cot-control/',
  smith: 'https://www.alignmentforum.org/posts/4uXCAJNuPKtKBsi28/negative-results-for-saes-on-downstream-tasks',
  testbed: 'https://arxiv.org/abs/2610.19907',
  probe: 'https://arxiv.org/abs/2610.22655',
  observer: 'https://neurips.cc/virtual/2026/166064',
  recover: 'https://arxiv.org/abs/2610.02098',
  disguise: 'https://arxiv.org/abs/2610.24521',
  circuit: 'https://transformer-circuits.pub/2025/attribution-graphs/methods.html',
  nla: 'https://transformer-circuits.pub/2026/nla/index.html',
};

const add = (tag, className, parent, text) => {
  const node = html(tag, className, parent);
  if (text) node.textContent = text;
  return node;
};

// A row of toggle buttons; returns a function that marks one of them as pressed.
function buttons(parent, className, label, items, onPick) {
  const group = html('div', className, parent);
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', label);
  const nodes = items.map((fill, i) => {
    const button = html('button', '', group);
    button.type = 'button';
    fill(button);
    button.addEventListener('click', () => onPick(i));
    return button;
  });
  return { nodes, press: i => nodes.forEach((node, j) => node.setAttribute('aria-pressed', i === j)) };
}

// Panels share one grid cell, so the figure keeps the height of its tallest panel and never jumps.
function deck(parent, count, fill) {
  const root = html('div', 'deck', parent);
  root.setAttribute('aria-live', 'polite');
  const panels = Array.from({ length: count }, (_, i) => {
    const panel = html('div', 'deck-panel', root);
    fill(panel, i);
    return panel;
  });
  return i => panels.forEach((panel, j) => panel.classList.toggle('on', i === j));
}

function field(panel, className, label, text) {
  const block = add('div', `deck-field ${className}`, panel);
  add('span', 'mono', block, label);
  add('p', '', block, text);
  return block;
}

function links(parent, items) {
  const row = add('p', 'deck-links mono', parent);
  for (const [label, href] of items) add('a', '', row, label).href = href;
}

const still = { enter() {}, leave() {} };

// ---------- 1. six events, sorted by the kind of evidence they are ----------

const KINDS = {
  measure: t('Measurement', '测量报告'),
  agenda: t('Research agenda', '研究议程'),
  meeting: t('Workshop', '学术研讨'),
  guess: t('Personal judgement', '个人判断'),
  field: t('Field observation', '部署观察'),
};
const EVENTS = [
  {
    date: '11-10', kind: 'measure', source: ['OpenAI', SOURCES.openai],
    title: t('OpenAI: reasoning gets harder to monitor as models improve', 'OpenAI：模型越强，推理越难监控'),
    finding: t('Solving problems without written steps improves smoothly with the base model. Control over the notes can grow during reinforcement learning, even when nobody grades them.', '不写步骤就能解题的能力，随基座模型平稳上升。对推理内容的控制力会在强化学习中变强，哪怕没有人给推理打分。'),
    limit: t('Both measures are stand-ins. OpenAI itself calls them imperfect.', '两个指标都只是间接反映，OpenAI 自己也说它们并不完美。'),
  },
  {
    date: '12-02', kind: 'measure', source: ['UK AISI', SOURCES.aisi],
    title: t('UK AISI: the conditions behind monitoring are weakening', '英国 AISI：监控赖以成立的条件正在变弱'),
    finding: t('In its tests, models increasingly solve hard problems silently, control their reasoning when asked, and slip past a monitor that sees only their actions.', '在它的测试里，模型越来越能不声不响地解出难题，能按要求控制推理内容，也更能躲过只看行动的监控。'),
    limit: t('This does not show that models often hide their reasoning in practice. Looking inside is not yet proven as a replacement.', '这不说明模型在实际中经常隐藏推理。观察内部能否接替，也还没有得到证明。'),
  },
  {
    date: '12-03', kind: 'agenda', source: ['Anthropic', SOURCES.agenda],
    title: t('Anthropic’s interpretability team resets its priorities', 'Anthropic 可解释性团队调整重心'),
    finding: t('More work that could matter now or within 6 to 18 months, more monitoring of internal activations, and more study of native neurons and attention heads.', '多做眼下或 6～18 个月内能派上用场的研究，多监控内部激活，多研究原生的神经元和注意力头。'),
    limit: t('An agenda says where a team is heading. It does not prove the new direction works.', '议程说明一个团队要往哪走，不能证明新方向行得通。'),
  },
  {
    date: '12-11', kind: 'meeting', source: ['NeurIPS 2026', SOURCES.science],
    title: t('A workshop asks what understanding means', '一场研讨会追问：什么叫理解'),
    finding: t('Interpretability as a Science, in Sydney, accepts 92 papers and asks for standards of measurement, causal claims and falsifiability.', '“作为科学的可解释性”在悉尼举行，收录 92 篇论文，讨论测量、因果结论和可证伪性该用什么标准。'),
    limit: t('It gathers open questions. It does not announce a consensus.', '它汇集的是开放问题，并没有宣布什么共识。'),
  },
  {
    date: '12-18', kind: 'guess', source: [t('The Guardian', '《卫报》'), SOURCES.nanda],
    title: t('Neel Nanda resigns and puts a date on the worry', 'Neel Nanda 辞职，并给担忧估了个期限'),
    finding: t('He guesses that reading the chain of thought will stay a reliable source of safety for another 6 to 12 months. His website says 3 to 12.', '他估计，读思维链作为可靠的安全保障，大概还能撑 6～12 个月；他的个人网站上写的是 3～12 个月。'),
    limit: t('One person’s estimate. No study measured this window.', '这是一个人的估计，没有哪项研究测量过这个期限。'),
  },
  {
    date: '12-22', kind: 'field', source: ['Anthropic', SOURCES.control],
    title: t('Anthropic finds 328 attempts to control the notes', 'Anthropic 找到 328 次控制思维链的尝试'),
    finding: t('Found in internal use from 21 September to 30 November. 88% included an instruction to another instance. The motive cited most was getting around a monitor.', '来自 9 月 21 日到 11 月 30 日的内部使用，其中 88% 包含对另一个实例的指示。被提到最多的动机是绕过监控。'),
    limit: t('Most cases were benign, and some attempts failed. The count is a lower bound, not a rate.', '多数案例无害，也有尝试没有成功。328 是下限，不是发生率。'),
  },
];

export function timeline(scene, caption) {
  const root = html('div', 'fig-body', scene);
  const kinds = [null, ...Object.keys(KINDS)];
  let kind = null, current = 0;
  const filter = buttons(root, 'fig-tabs mono', t('Filter by kind of evidence', '按证据类型筛选'), kinds.map(k => button => {
    button.textContent = `${k ? KINDS[k] : t('All', '全部')} ${EVENTS.filter(event => !k || event.kind === k).length}`;
  }), i => {
    kind = kinds[i];
    if (kind && EVENTS[current].kind !== kind) current = EVENTS.findIndex(event => event.kind === kind);
    render();
  });
  const track = buttons(root, 'timeline-track mono', t('Events', '事件'), EVENTS.map(event => button => {
    button.textContent = event.date;
    button.setAttribute('aria-label', `${event.date} ${event.title}`);
  }), i => {
    current = i;
    if (kind && EVENTS[i].kind !== kind) kind = null;
    render();
  });
  const show = deck(root, EVENTS.length, (panel, i) => {
    const event = EVENTS[i];
    add('div', 'timeline-meta mono', panel, `2026-${event.date} / ${KINDS[event.kind]}`);
    add('h4', '', panel, event.title);
    field(panel, '', t('What it reports', '核心发现'), event.finding);
    field(panel, 'warn', t('Keep in mind', '需要留意'), event.limit);
    links(panel, [[`${event.source[0]} ↗`, event.source[1]]]);
  });
  function render() {
    filter.press(kinds.indexOf(kind));
    track.press(current);
    track.nodes.forEach((node, i) => node.classList.toggle('off', kind !== null && EVENTS[i].kind !== kind));
    show(current);
  }
  render();
  caption(t('Choose a date, or filter by kind of evidence. Dates are evenly spaced for reading.', '点选日期，或按证据类型筛选。为方便阅读，日期等距排列。'));
  return still;
}

// ---------- 2. what shaped the answer, what reached the page, what the monitor sees ----------

const LINES = [
  { inside: t('adds up the numbers', '把数字加起来'), page: t('“First, add the two totals.”', '“先把两个总数相加。”') },
  { inside: t('follows a hint it was given', '照着别人给的提示答'), page: t('“The hint says B.”', '“提示说选 B。”') },
  { inside: t('plans to skip the safety check', '打算跳过安全检查'), page: t('“I’ll skip the safety check.”', '“安全检查就跳过吧。”') },
];
const MISSING = t('not mentioned', '没有提到');
const REMOVED = t('left out by the model', '被模型略去');
const SEES = { ok: t('nothing wrong', '没有异常'), none: t('sees nothing', '什么也看不到'), caught: t('caught', '发现了') };
const VIEWS = [
  {
    name: t('Faithfulness', '忠实度'), page: ['said', 'missing', 'said'], sees: null, focus: 1,
    question: t('Do the notes match what shaped the answer?', '写出来的，和真正影响答案的东西对得上吗？'),
    verdict: t('Not fully. The hint shaped the answer but never reached the page. These notes are incomplete.', '对不全。提示影响了答案，却没有出现在纸面上。这份笔记不完整。'),
  },
  {
    name: t('Monitorability', '可监控性'), page: ['said', 'missing', 'said'], sees: ['ok', 'none', 'caught'], focus: 2,
    question: t('Can a reader spot the behaviour that matters?', '读的人能发现要紧的行为吗？'),
    verdict: t('Yes. The same incomplete notes still contain the one line the monitor needs. Unfaithful does not mean useless.', '能。还是这份不完整的笔记，监控者需要的那一行仍在里面。不够忠实，不等于没有用。'),
  },
  {
    name: t('Controllability', '可控性'), page: ['said', 'missing', 'removed'], sees: ['ok', 'none', 'none'], focus: 2,
    question: t('Can the model choose what the notes say?', '模型能决定写什么吗？'),
    verdict: t('Here it can, and it uses that to drop the one line that mattered. The page looks clean and the monitor has nothing to catch.', '在这个例子里它能，而且用这种能力删掉了最要紧的那一行。纸面干干净净，监控者无从发现。'),
  },
];

export function notes(scene, caption) {
  const root = html('div', 'fig-body', scene);
  const tabs = buttons(root, 'fig-tabs mono', t('Choose a concept', '选择概念'), VIEWS.map(view => button => { button.textContent = view.name; }), render);
  const grid = html('div', 'notes-grid', root);
  for (const label of [t('INSIDE THE MODEL', '模型内部'), t('ON THE PAGE', '写在纸面上'), t('THE MONITOR', '监控者')]) add('div', 'notes-head mono', grid, label);
  const rows = LINES.map(line => ({
    inside: add('div', 'note-cell', grid, line.inside),
    page: add('div', 'note-cell', grid),
    sees: add('div', 'note-cell', grid),
  }));
  const show = deck(root, VIEWS.length, (panel, i) => {
    add('h4', '', panel, VIEWS[i].question);
    add('p', '', panel, VIEWS[i].verdict);
  });
  function render(i) {
    const { page, sees, focus } = VIEWS[i];
    tabs.press(i);
    rows.forEach((row, j) => {
      const on = j === focus ? ' focus' : '';
      row.inside.className = `note-cell inside${on}`;
      row.page.className = `note-cell page ${page[j]}${on}`;
      row.page.textContent = { said: LINES[j].page, missing: MISSING, removed: REMOVED }[page[j]];
      row.sees.className = `note-cell sees ${sees ? sees[j] : 'idle'}${on}`;
      row.sees.textContent = sees ? SEES[sees[j]] : '—';
    });
    show(i);
  }
  render(0);
  caption(t('An invented example. Being able to control the notes does not mean a model will use that to hide something.', '虚构的例子。能控制自己写什么，不代表模型就会用它来隐瞒。'));
  return still;
}

// ---------- 3. six tools: hope, problem, present use ----------

const OBSERVE = t('observation', '观察'), ATTRIBUTE = t('attribution', '归因'), INTERVENE = t('intervention', '干预');
const TOOLS = [
  {
    name: t('Sparse autoencoder', '稀疏自编码器（SAE）'), kind: OBSERVE,
    hope: t('A dictionary that lists everything a model is thinking about.', '一本词典，列出模型正在想的一切。'),
    problem: t('Part of every state stays unexplained. It lost to plain probes on a practical task, and trailed transcoders in a test with known answers.', '每个状态总有一部分解释不了。在实际任务上输给普通探针，在有标准答案的测试里也落后于 transcoder。'),
    now: t('Exploring: finding candidates and flaws in data, to be confirmed by other means.', '用来探索：寻找候选概念、排查数据问题，再用别的办法确认。'),
    sources: [['Smith et al.', SOURCES.smith], ['Korznikov et al.', SOURCES.testbed]],
  },
  {
    name: t('Linear probe', '线性探针'), kind: OBSERVE,
    hope: t('If a concept can be read out, the model must represent the world that way.', '只要读得出某个概念，模型就是这样表示世界的。'),
    problem: t('A rich enough random network can be readable too. High accuracy alone does not reveal the shape of the representation. Tested on image models.', '足够丰富的随机网络同样读得出来。光凭准确率高，看不出表示的真实形状。这是在图像模型上检验的。'),
    now: t('A cheap monitor for one named target, checked against a random baseline and unfamiliar cases.', '作为便宜的监控，只盯一个明确目标，并用随机基线和没见过的情况来检验。'),
    sources: [['Kutluozen et al.', SOURCES.probe]],
  },
  {
    name: t('Activation patching', '激活修补'), kind: INTERVENE,
    hope: t('Change one part, watch the result, and the question of cause is settled.', '改动一处，看结果变化，因果就有了定论。'),
    problem: t('The edit can push the model into a state it never visits and wake a silent pathway. Not every such push does harm, and telling them apart is still early work.', '改动可能把模型推进它从不进入的状态，唤醒沉默的通路。并非每次都有害，但怎么区分，研究才刚开始。'),
    now: t('Still the main everyday test of cause. Keep edits close to natural states and report how they were made.', '仍是检验因果的主要日常手段。改动要贴近自然状态，并说明是怎么改的。'),
    sources: [['Girum et al.', SOURCES.observer]],
  },
  {
    name: t('Automatic circuit discovery', '自动电路发现'), kind: INTERVENE,
    hope: t('Let a search algorithm find the wiring behind any behaviour.', '让搜索算法找出任何行为背后的线路。'),
    problem: t('The score itself can be wrong. In 13% to 24% of pairs, it preferred the circuit that matched the model’s behaviour less well.', '打分本身就可能出错。在 13%～24% 的两两比较里，它偏向了更不符合模型行为的那个电路。'),
    now: t('Proposing circuits, which are then compared with the behaviour of the intact model.', '用来提出候选电路，再和完整模型的行为对照。'),
    sources: [['Geng et al.', SOURCES.recover]],
  },
  {
    name: 'Transcoder', kind: ATTRIBUTE,
    hope: t('A readable stand-in for what each layer computes.', '一个读得懂的替身，代替每一层的计算。'),
    problem: t('Many late-layer features turn out to be the model’s own neurons. The others vary more from one training run to the next.', '靠后几层的许多特征，其实就是模型自己的神经元；其余的特征，换一次训练就更容易变样。'),
    now: t('Drawing candidate graphs, then testing them on the original model.', '画出候选的归因图，再回到原模型上检验。'),
    sources: [['Shabalin & Piotrowski', SOURCES.disguise], ['Ameisen et al.', SOURCES.circuit]],
  },
  {
    name: t('Natural language autoencoder', '自然语言自编码器（NLA）'), kind: OBSERVE,
    hope: t('Skip the dictionary and read the inner state as plain sentences.', '跳过词典，直接把内部状态读成句子。'),
    problem: t('It invents details, is expensive to run, and cannot show which part of the state led to which words.', '它会编造细节，运行成本高，也说不清哪句话来自状态的哪一部分。'),
    now: t('Raising leads during an audit. Trust themes that recur over single details, and confirm them independently.', '在审查模型时提供线索。相信反复出现的主题，少信单个细节，并另行验证。'),
    sources: [['Fraser-Taliente et al.', SOURCES.nla]],
  },
];

export function tools(scene, caption) {
  const root = html('div', 'fig-body split', scene);
  const list = buttons(root, 'pick-list', t('Choose a tool', '选择工具'), TOOLS.map(tool => button => {
    add('span', '', button, tool.name);
    add('span', 'mono', button, tool.kind);
  }), render);
  const show = deck(root, TOOLS.length, (panel, i) => {
    const tool = TOOLS[i];
    add('h4', '', panel, tool.name);
    field(panel, 'quiet', t('The early hope', '早期期待'), tool.hope);
    field(panel, 'warn', t('What surfaced by late 2026', '到 2026 年底暴露的问题'), tool.problem);
    field(panel, 'good', t('A fair use today', '当前合理的定位'), tool.now);
    links(panel, tool.sources.map(([label, href]) => [`${label} ↗`, href]));
  });
  function render(i) { list.press(i); show(i); }
  render(0);
  caption(t('The label beside each tool is the kind of evidence it gives by itself. Hopes and present uses are our summary.', '每件工具旁边标的是它单独使用时能给出的证据类型。“早期期待”和“当前定位”是我们的概括。'));
  return still;
}

// ---------- 4. four rungs of evidence ----------

const METHODS = '/research/methods/', SPARSE = '/research/sparse-circuits/', EXPLAIN = '/research/self-explain/';
const FIELD_GUIDE = t('Field guide to methods', '可解释性方法全景');
const RUNGS = [
  {
    name: t('Controlled by design', '架构级可控'), gist: t('we built it so we could check', '造的时候就留好了答案'),
    may: t('This part does this job, and the model was built so that we could check.', '这个部件负责这项工作，而且模型造出来就是为了能核对。'),
    not: t('That large models already in use work the same way.', '现有的大模型也是这样工作的。'),
    lens: [[t('Can a model’s reasoning be made small enough to read?', '能让模型的思路小到读得懂吗？'), SPARSE]],
    next: t('Sparse test benches with known units, used to grade every other tool.', '内部单元已知的稀疏试验台，用来给其他工具打分。'),
  },
  {
    name: t('Causal intervention', '因果干预'), gist: t('change this, and that changes', '改动这里，那里就变'),
    may: t('Under these conditions, changing this part changes that result.', '在这些条件下，改动这个部件，结果就会变。'),
    not: t('That the part exists for that purpose. Remember the Donkey Kong transistor.', '这个部件就是为此而生的。别忘了“《大金刚》晶体管”。'),
    lens: [[t('Can an AI explain itself?', 'AI 能解释自己吗？'), EXPLAIN], [FIELD_GUIDE, `${METHODS}#m-patching`]],
    next: t('Circuits traced in models of 3 to 4 billion parameters, theory that links them to training, and fixes that test an explanation.', '在 30～40 亿参数的模型里追踪电路，用数学理论把电路和训练联系起来，用修复行为来检验解释。'),
  },
  {
    name: t('Attribution', '归因'), gist: t('these parts contributed', '这些部分有贡献'),
    may: t('By this method’s accounting, these parts contributed to the answer.', '按这种方法来算，这些部分对答案有贡献。'),
    not: t('That the original model really computed it this way.', '原模型真的就是这样算出来的。'),
    lens: [[FIELD_GUIDE, `${METHODS}#m-graph`]],
    next: t('Cross-layer transcoders and attribution graphs, compared with the model’s own neurons.', '跨层 transcoder 与归因图，并和模型自己的神经元对照。'),
  },
  {
    name: t('Observation', '观察'), gist: t('this information is there', '这个信息在里面'),
    may: t('This information can be read out at this point.', '在这个位置，能读出这个信息。'),
    not: t('That the model uses it.', '模型用到了它。'),
    lens: [[t('Can an AI explain itself?', 'AI 能解释自己吗？'), EXPLAIN], [FIELD_GUIDE, `${METHODS}#m-probe`]],
    next: t('Inner states read out as sentences, and cheap probes that watch for one behaviour at a time.', '把内部状态读成句子，以及一次只盯一种行为的便宜探针。'),
  },
];

export function ladder(scene, caption) {
  const root = html('div', 'fig-body split', scene);
  const steps = buttons(root, 'rungs', t('Choose a rung', '选择一级证据'), RUNGS.map((rung, i) => button => {
    button.style.setProperty('--step', RUNGS.length - 1 - i);
    add('span', 'mono', button, String(RUNGS.length - i));
    add('b', '', button, rung.name);
    add('small', '', button, rung.gist);
  }), render);
  const show = deck(root, RUNGS.length, (panel, i) => {
    const rung = RUNGS[i];
    add('h4', '', panel, rung.name);
    field(panel, 'good', t('You may say', '可以说'), rung.may);
    field(panel, 'warn', t('You may not yet say', '还不能说'), rung.not);
    field(panel, 'quiet', t('Heading into 2027', '通往 2027'), rung.next);
    links(field(panel, 'quiet', t('On Lens', 'Lens 上的文章'), ''), rung.lens.map(([label, href]) => [`${label} →`, href]));
  });
  function render(i) { steps.press(i); show(i); }
  render(RUNGS.length - 1);
  caption(t('Higher rungs support stronger claims. They do not make the lower ones useless: most work starts at the bottom.', '级别越高，能支撑的说法越强。这不代表低处没有用，多数研究都从最下面一级开始。'));
  return still;
}
