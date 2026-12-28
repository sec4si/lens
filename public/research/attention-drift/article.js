import '/js/page.js';
import { t } from '/js/util.js';
import { scrolly } from '/js/scrolly.js';
import { denseMap, denseFocus, hybridMap, hybridFocus, oneAxis, twoAxes } from './figs.js';

document.title = t('Can you see a model lose focus before it obeys? — Lens', '能在模型听从错误指令之前，看见它走神吗？ — Lens');
const data = await (await fetch('./data.json')).json();
await document.fonts.ready;

const using = fig => (scene, caption) => fig(scene, caption, data);
const [dense, hybrid, plane] = document.querySelectorAll('.scrolly-block');
scrolly(dense, [using(denseMap), using(denseFocus)]);
scrolly(hybrid, [using(hybridMap), using(hybridFocus)]);
scrolly(plane, [using(oneAxis), using(twoAxes)]);
