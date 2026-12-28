import '/js/page.js';
import { t } from '/js/util.js';
import { scrolly } from '/js/scrolly.js';
import { denseMap, denseFocus, hybridFocus, hybridMap, layerMeans, twoAxes, leaveOneOut } from './figs.js';

document.title = t('Does looking inside a model mean we understand it? — Lens', '看见模型内部，就算理解它了吗？ — Lens');
const data = await (await fetch('./data.json')).json();
await document.fonts.ready;

const using = fig => (scene, caption) => fig(scene, caption, data);
const [dense, hybrid, plane] = document.querySelectorAll('.scrolly-block');
scrolly(dense, [using(denseMap), using(denseFocus)]);
scrolly(hybrid, [using(hybridFocus), using(hybridMap), using(layerMeans)]);
scrolly(plane, [using(twoAxes), using(leaveOneOut)]);
