import '/js/page.js';
import { t } from '/js/util.js';
import { inline } from '/js/scrolly.js';
import { timeline, notes, tools, ladder } from './figs.js';

document.title = t('December 2026: interpretability changes course — Lens', '2026 年 12 月：可解释性的转向 — Lens');

for (const [id, figure] of [['timeline', timeline], ['notes', notes], ['tools', tools], ['ladder', ladder]]) {
  inline(document.querySelector(`#fig-${id} .stage`), figure);
}
