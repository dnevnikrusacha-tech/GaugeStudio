import {
  Box,
  CircleGauge,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  RotateCw,
  Pencil,
  Undo2,
  Redo2,
  Globe,
  FolderOpen,
  Download,
  Plus,
  Minus,
  Maximize,
  Minimize,
  Play,
  Pause,
  Move3d,
  Trash2,
  Save,
  FilePlus2,
  FileImage,
  Printer,
  X,
  Scan,
  Check,
  ImagePlus,
  Info,
  type IconNode,
} from 'lucide';
import {
  initial,
  changeUnit,
  parseNumber,
  unitLabel,
  units,
  range,
  valid,
  value,
  division,
  escape as esc,
  loadProject,
  addZone,
  fmt,
  diameters,
  threads,
  convert,
  type Unit,
  type Project,
  type Lang,
} from './model.ts';
import { face, hand } from './dial.ts';
import { Viewer } from './viewer.ts';

// Keep the full PNG in the standalone file. Project JSON only needs a flag.
const companyLogo = document.querySelector<HTMLImageElement>('#companyLogo')!.src;
const renderDial = (needle = false) => face(p, lang, needle, companyLogo);
const external = (url: string, label: string) =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const site = 'https://tompribor.ru/';
const repository = 'https://github.com/dnevnikrusacha-tech/GaugeStudio';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const input = (id: string) => $<HTMLInputElement>(id);
const icon = (i: IconNode, size = 18) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${i
    .map(
      ([tag, props]) =>
        `<${tag} ${Object.entries(props)
          .map(([k, v]) => `${k}="${v}"`)
          .join(' ')}/>`,
    )
    .join('')}</svg>`;
const storageKey = 'gaugeStudio.project.v1';
let p = structuredClone(initial),
  lang: Lang = 'ru';
let stored = false;
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    p = loadProject(saved);
    stored = true;
  }
  if (localStorage.getItem('gaugeStudio.language') === 'en') lang = 'en';
} catch {}
const t = (ru: string, en: string) => (lang === 'ru' ? ru : en);
const number = (n: number) => fmt(n, lang, 8);
const unit = () => unitLabel(p.unit, lang);
const undo: Project[] = [],
  redo: Project[] = [];
let tab = 0,
  mode: '3d' | 'flat' = '3d',
  viewer: Viewer | undefined,
  zoom = 1,
  playing = false,
  previousTime = 0,
  direction = 1;
const dialog = $<HTMLDialogElement>('modal');
let toastTimer = 0;
function notify(msg: string) {
  $('toast').textContent = msg;
  $('toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => $('toast').classList.remove('visible'), 3800);
}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(p));
    localStorage.setItem('gaugeStudio.language', lang);
    stored = true;
  } catch {
    stored = false;
  }
}
const button = (id: string, svg: IconNode, label: string, cls = 'tool', show = false) =>
  `<button id="${id}" class="${cls}" aria-label="${label}" title="${label}">${icon(svg)}${show ? `<span>${label}</span>` : ''}</button>`;
const bind = (id: string, action: () => void) => {
  $(id).onclick = action;
};
const change = (id: string, action: (value: string) => void) => {
  input(id).onchange = (e) => action((e.target as HTMLInputElement).value);
};
const opt = (v: string | number, label: string | number, selected: string | number) =>
  `<option value="${v}" ${v === selected ? 'selected' : ''}>${label}</option>`;
const choices = (arr: (string | number)[], current: string | number) =>
  arr.map((v) => opt(v, v, current)).join('');
const select = (id: string, label: string, options: string) =>
  `<label>${label}<span class="select"><select id="${id}">${options}</select>${icon(ChevronDown, 16)}</span></label>`;
const field = (id: string, title: string, v: number) =>
  `<label>${title}<input id="${id}" type="text" inputmode="decimal" maxlength="18" value="${number(v)}"></label>`;
const note = () =>
  t(
    'Эскиз для согласования. Размеры и резьба условные. Для изготовления нужна проверка инженера.',
    'Concept sketch. Dimensions and threads are illustrative. Engineering review is required before manufacturing.',
  );
const labels = () => [t('Шкала', 'Scale'), t('Корпус', 'Case'), t('Оформление', 'Design')];
function mount() {
  $('app').innerHTML = `<header>
    <div class="wordmark"><a id="company" href="${site}" target="_blank" rel="noopener noreferrer"><img src="${companyLogo}" alt="ТомПрибор"></a><span>Gauge Studio</span></div>
    <i class="sep name-sep"></i><button id="title"></button>
    <div class="grow"></div>
    ${button('undo', Undo2, '')}${button('redo', Redo2, '')}<i class="sep"></i>
    <button id="lang">${icon(Globe, 17)}<span></span></button>
    <button id="project" class="outlined">${icon(FolderOpen)}<span></span>${icon(ChevronDown, 15)}</button>
    <button id="export" class="primary">${icon(Download)}<span></span></button>
  </header>
  <div id="work">
    <aside><div class="heading"><h1 id="settings"></h1>${button('reset', RotateCcw, '')}</div>
    <div id="tabs"></div><div id="fields"></div>
    <div id="asideFoot"></div></aside>
    <section id="stage">
      <div id="toolbar">
        <div class="group" id="modes"></div><div class="grow"></div>
        <div class="group" id="views"></div>
        <div class="group"><button id="full" class="tool"></button></div>
      </div>
      <div id="surface"><canvas tabindex="0" id="model"></canvas><div id="flat" hidden></div></div>
      <div id="zoom" class="group">${button('out', Minus, '')}<button id="percent"></button>${button('in', Plus, '')}<i class="sep"></i>${button('fit', Scan, '')}</div>
      <div id="hint"></div>
      <div id="pressure">
        <div class="read"><label id="readLabel" for="reading"></label><div><input id="reading" inputmode="decimal" maxlength="18"><span id="u"></span></div></div>
        <div class="slider"><input id="slider" type="range" min="0" max="10000" step="1"><div><span id="low"></span><span id="high"></span></div></div>
        <button id="play"></button>
      </div>
    </section>
  </div>
  <input id="openFile" type="file" accept=".json,application/json" hidden>
  <input id="logoFile" type="file" accept="image/png,image/jpeg" hidden>`;
  const canvas = $<HTMLCanvasElement>('model');
  window.addEventListener('beforeprint', prepareSheet);
  try {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true });
    if (gl) viewer = new Viewer(canvas, gl);
    else mode = 'flat';
  } catch {
    mode = 'flat';
  }
  new ResizeObserver(() => viewer?.render()).observe($('surface'));
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    mode = 'flat';
    viewer = undefined;
    translate();
    notify(t('3D недоступно. Открыт циферблат.', '3D unavailable. Showing the dial.'));
  });
  bind('undo', () => historyMove(undo, redo));
  bind('redo', () => historyMove(redo, undo));
  bind('reset', () => {
    stop();
    commit({ ...structuredClone(initial), name: p.name });
    fit();
  });
  bind('lang', () => {
    lang = lang === 'ru' ? 'en' : 'ru';
    save();
    translate();
  });
  bind('title', rename);
  bind('project', projectDialog);
  bind('export', exportDialog);
  bind('full', () => {
    $('app').classList.toggle('expanded');
    updateFull();
    viewer?.render();
  });
  bind('in', () => rescale(zoom + 0.15));
  bind('out', () => rescale(zoom - 0.15));
  bind('fit', fit);
  bind('percent', () => rescale(1));
  bind('play', () => {
    if (playing) stop();
    else {
      playing = true;
      previousTime = 0;
      updatePlay();
      requestAnimationFrame(step);
    }
  });
  const slider = input('slider');
  slider.oninput = () => {
    stop();
    p = { ...p, position: +slider.value / 10000 };
    drawReading();
  };
  slider.onchange = save;
  input('reading').onfocus = stop;
  input('reading').oninput = () => {
    input('reading').style.width = Math.max(1, input('reading').value.length * 0.64 + 0.4) + 'em';
  };
  change('reading', (s) => {
    const v = parseNumber(s);
    if (!Number.isFinite(v) || v < p.min || v > p.max) {
      notify(t('Введите давление в пределах шкалы.', 'Enter a pressure within the scale.'));
      input('reading').value = number(value(p));
      return;
    }
    p = { ...p, position: (v - p.min) / (p.max - p.min) };
    save();
    drawReading();
  });
  input('reading').onkeydown = (e) => {
    if (e.key === 'Enter') input('reading').blur();
  };
  input('openFile').onchange = readFile;
  input('logoFile').onchange = readLogo;
  let drag: { x: number; y: number; id: number } | undefined;
  canvas.onpointerdown = (e) => {
    if (!viewer || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  canvas.onpointermove = (e) => {
    if (!viewer || drag?.id !== e.pointerId) return;
    rotate((e.clientX - drag.x) * 0.011, (e.clientY - drag.y) * 0.009);
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onlostpointercapture = () => {
    drag = undefined;
  };
  canvas.onkeydown = (e) => {
    const a = (
      { ArrowLeft: [-0.22, 0], ArrowRight: [0.22, 0], ArrowUp: [0, -0.17], ArrowDown: [0, 0.17] } as Record<
        string,
        number[]
      >
    )[e.key];
    if (a) {
      e.preventDefault();
      rotate(a[0], a[1]);
    }
    if (e.key === 'Home') fit();
  };
  document.addEventListener('keydown', (e) => {
    if (dialog.open) return;
    if (e.key === 'Escape' && $('app').classList.contains('expanded')) $('full').click();
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (e.ctrlKey || e.metaKey) {
      const k = e.code;
      if (k === 'KeyZ' || k === 'KeyY') {
        e.preventDefault();
        $(e.shiftKey || k === 'KeyY' ? 'redo' : 'undo').click();
      }
      if (k === 'KeyS') {
        e.preventDefault();
        downloadProject();
      }
    }
  });
  translate();
}
function title(id: string, text: string) {
  const node = $(id);
  node.title = text;
  node.setAttribute('aria-label', text);
}
function translate() {
  document.documentElement.lang = lang;
  title('company', t('ТомПрибор · сайт разработчика', 'TomPribor · developer website'));
  $('company').querySelector('img')!.alt = t('ТомПрибор', 'TomPribor');
  $('settings').textContent = t('Параметры', 'Parameters');
  for (const [id, s] of Object.entries({
    undo: t('Отменить', 'Undo'),
    redo: t('Повторить', 'Redo'),
    reset: t('Сбросить параметры', 'Reset parameters'),
    percent: t('Масштаб 100%', 'Reset zoom'),
    fit: t('Исходный вид', 'Reset view'),
    in: t('Приблизить', 'Zoom in'),
    out: t('Отдалить', 'Zoom out'),
    title: t('Переименовать проект', 'Rename project'),
    project: t('Проект', 'Project'),
    export: t('Экспорт', 'Export'),
    lang: t('Switch to English', 'Переключить на русский'),
    model: t(
      'Вращение мышью или стрелками. Home возвращает исходный вид.',
      'Drag or use arrow keys to rotate. Press Home to reset.',
    ),
    slider: t('Положение стрелки', 'Needle position'),
  }))
    title(id, s);
  for (const id of ['project', 'export', 'lang'])
    $(id).querySelector('span')!.textContent = id === 'lang' ? lang.toUpperCase() : $(id).title;
  $('lang').setAttribute('aria-label', lang.toUpperCase() + ' · ' + $('lang').title);
  $('readLabel').textContent = t('Давление', 'Pressure');
  $('stage').setAttribute('aria-label', t('Просмотр', 'Preview'));
  $('modes').innerHTML =
    button('three', Box, t('3D-модель', '3D view'), 'switch', true) +
    button('two', CircleGauge, t('Циферблат', 'Dial'), 'switch', true);
  $<HTMLButtonElement>('three').disabled = !viewer;
  if (!viewer) title('three', t('Для 3D нужен WebGL 2', '3D requires WebGL 2'));
  bind('three', () => setMode('3d'));
  bind('two', () => setMode('flat'));
  $('views').innerHTML =
    button('left', RotateCcw, t('Повернуть влево', 'Rotate left')) +
    button('front', Move3d, t('Вид спереди', 'Front view')) +
    button('right', RotateCw, t('Повернуть вправо', 'Rotate right'));
  bind('left', () => rotate(-Math.PI / 4, 0));
  bind('right', () => rotate(Math.PI / 4, 0));
  bind('front', () => {
    if (viewer) {
      viewer.angle = viewer.tilt = 0;
      viewer.render();
    }
  });
  $('tabs').innerHTML = labels()
    .map((s, i) => `<button id="tab${i}">${s}</button>`)
    .join('');
  labels().forEach((_, i) =>
    bind('tab' + i, () => {
      tab = i;
      panel();
      $('fields').scrollTop = 0;
    }),
  );
  updateFull();
  updatePlay();
  setMode(mode);
  refresh();
}
function setMode(m: typeof mode) {
  mode = m;
  $('model').hidden = m !== '3d';
  $('views').hidden = m !== '3d';
  $('flat').hidden = m !== 'flat';
  $('three').setAttribute('aria-pressed', String(m === '3d'));
  $('two').setAttribute('aria-pressed', String(m === 'flat'));
  $('hint').innerHTML =
    m === '3d'
      ? icon(Move3d, 16) + t('Вращайте мышью или стрелками', 'Drag or use arrow keys to rotate')
      : viewer
        ? t('Эскиз циферблата', 'Dial sketch')
        : t('Для 3D нужен WebGL 2', 'WebGL 2 required for 3D');
  rescale(zoom);
  drawReading();
}
function updateFull() {
  const expanded = $('app').classList.contains('expanded');
  title(
    'full',
    expanded ? t('Вернуться к настройкам', 'Back to settings') : t('Развернуть', 'Expand preview'),
  );
  $('full').innerHTML = icon(expanded ? Minimize : Maximize);
}
function rotate(a: number, b: number) {
  if (viewer) {
    viewer.angle += a;
    viewer.tilt = Math.min(1.5, Math.max(-1.5, viewer.tilt + b));
    viewer.render();
  }
}
function fit() {
  if (viewer) {
    viewer.angle = -0.31;
    viewer.tilt = 0.115;
  }
  rescale(1);
}
function rescale(n: number) {
  zoom = Math.max(0.55, Math.min(2.5, n));
  $('percent').textContent = Math.round(zoom * 100) + '%';
  $<HTMLButtonElement>('in').disabled = zoom >= 2.5;
  $<HTMLButtonElement>('out').disabled = zoom <= 0.55;
  $('flat').style.transform = 'scale(' + zoom + ')';
  if (viewer) {
    viewer.zoom = zoom;
    viewer.render();
  }
}
function remember(stack: Project[]) {
  stack.push(p);
  if (stack.length > 40) stack.shift();
}
function commit(next: Project, message?: string) {
  if (!valid(next)) {
    notify(message ?? t('Проверьте границы и деления шкалы.', 'Check the scale limits and divisions.'));
    panel();
    return;
  }
  if (JSON.stringify(next) === JSON.stringify(p)) {
    panel();
    return;
  }
  remember(undo);
  redo.length = 0;
  p = next;
  save();
  refresh();
}
function edit(changes: Partial<Project>) {
  commit({ ...p, ...changes });
}
function historyMove(from: Project[], to: Project[]) {
  if (!from.length) return;
  stop();
  remember(to);
  p = from.pop()!;
  save();
  refresh();
}
function refresh() {
  $('title').innerHTML = `<span>${esc(p.name)}</span>${icon(Pencil, 14)}`;
  $('title').setAttribute('aria-label', p.name + ' · ' + $('title').title);
  $<HTMLButtonElement>('undo').disabled = !undo.length;
  $<HTMLButtonElement>('redo').disabled = !redo.length;
  panel();
  const svg = renderDial();
  $('flat').innerHTML = svg.replace('</svg>', '<g id="hands"></g></svg>');
  $('flat').setAttribute('role', 'img');
  $('flat').setAttribute(
    'aria-label',
    t('Шкала', 'Scale') + ' ' + number(p.min) + ' … ' + number(p.max) + ' ' + unit(),
  );
  $('low').textContent = number(p.min);
  $('high').textContent = number(p.max);
  $('u').textContent = unit();
  if (viewer) viewer.update(p, svg);
  drawReading();
}
function drawReading() {
  converter();
  if (document.activeElement !== input('reading'))
    input('reading').value = playing
      ? fmt(value(p), lang, Math.min(8, Math.max(1, 1 - Math.floor(Math.log10(division(p))))))
      : number(value(p));
  input('reading').style.width = Math.max(1, input('reading').value.length * 0.64 + 0.22) + 'em';
  input('slider').value = String(Math.round(p.position * 10000));
  input('slider').style.setProperty('--pos', p.position * 100 + '%');
  input('slider').setAttribute('aria-valuetext', number(value(p)) + ' ' + unit());
  if (mode === 'flat' && $('hands')) $('hands').innerHTML = hand(p);
  if (viewer && mode === '3d') {
    viewer.pivot.rotation.z = ((135 - p.position * 270) * Math.PI) / 180;
    viewer.render();
  }
}
function updatePlay() {
  $('play').innerHTML = icon(playing ? Pause : Play, 19);
  title(
    'play',
    playing ? t('Остановить', 'Pause') : t('Изменять давление автоматически', 'Simulate pressure'),
  );
}
function stop() {
  if (playing) {
    playing = false;
    save();
    updatePlay();
  }
}
function step(time: number) {
  if (!playing) return;
  const delta = previousTime ? Math.min(time - previousTime, 100) : 0;
  previousTime = time;
  const next = p.position + (direction * delta) / 6500;
  if (next >= 1 || next <= 0) direction = next <= 0 ? 1 : -1;
  p = { ...p, position: Math.max(0, Math.min(1, next)) };
  drawReading();
  requestAnimationFrame(step);
}

function panel() {
  const target = $('fields');
  const focus = document.activeElement instanceof HTMLElement ? document.activeElement.id : '';
  const scroll = target.scrollTop;
  labels().forEach((_, i) => $('tab' + i).setAttribute('aria-pressed', String(tab === i)));
  if (tab === 0) scalePanel(target);
  else if (tab === 1) casePanel(target);
  else designPanel(target);
  target.scrollTop = scroll;
  if (focus && $(focus) && target.contains($(focus))) $(focus).focus({ preventScroll: true });
  $('asideFoot').innerHTML = `${icon(Info, 16)}<div>${note()}
    <div class="credits">${external(site, 'tompribor.ru')}
    ${external(site + 'catalog/', t('Каталог', 'Catalogue'))}
    ${external(repository, 'GitHub')}</div></div>`;
  for (const node of target.querySelectorAll<HTMLInputElement>('input[type=text]'))
    node.onkeydown = (e) => {
      if (e.key === 'Enter') node.blur();
      if (e.key === 'Escape') {
        node.value = node.defaultValue;
        node.blur();
      }
    };
}
function scalePanel(el: HTMLElement) {
  const block = (s: string) => `<h2>${s}</h2>`;
  el.innerHTML = `<div class="section">
    <span class="label">${t('Единицы давления', 'Pressure units')}</span>
    <div class="units">${units.map((u) => `<button id="unit${u}" aria-pressed="${p.unit === u}">${unitLabel(u, lang)}</button>`).join('')}</div>
    <div class="pair">${field('min', t('Минимум', 'Minimum'), p.min)}${field('max', t('Максимум', 'Maximum'), p.max)}</div>
    <div class="pair">${select('major', t('Интервалы', 'Intervals'), choices([4, 5, 6, 7, 8, 9, 10, 11, 12], p.major))}
    ${select('minor', t('Делений в каждом', 'Divisions each'), choices([1, 2, 4, 5, 10, 20], p.minor))}</div>
    <div class="calc"><span>${t('Цена деления', 'Division value')}</span><strong>${number(division(p))} ${unit()}</strong></div>
    ${select(
      'secondary',
      t('Вторая шкала', 'Secondary scale'),
      opt('', t('Без второй шкалы', 'None'), p.secondary) +
        units
          .filter((u) => u !== p.unit)
          .map((u) => opt(u, unitLabel(u, lang), p.secondary))
          .join(''),
    )}
    </div><div class="section zones">
    <div class="row">${block(t('Цветовые зоны', 'Colour bands'))}
    <button id="toggle" role="switch" aria-label="${t('Показать зоны', 'Show bands')}" aria-checked="${p.arcs}"><i></i></button></div>
    ${
      p.arcs
        ? `<div class="zoneList">
      ${p.zones
        .map(
          (z, i) => `<div class="zone">
        <input type="color" aria-label="${t('Цвет зоны', 'Band colour')} ${i + 1}" id="color${i}" value="${z.color}">
        <input type="text" inputmode="decimal" maxlength="18" aria-label="${t('Начало зоны', 'Start of band')} ${i + 1}" id="from${i}" value="${number(z.from)}">
        <span>–</span>
        <input type="text" inputmode="decimal" maxlength="18" aria-label="${t('Конец зоны', 'End of band')} ${i + 1}" id="to${i}" value="${number(z.to)}">
        ${button('delete' + i, Trash2, t('Убрать зону ', 'Remove band ') + (i + 1))}
      </div>`,
        )
        .join('')}
    </div>${p.zones.length < 6 ? button('add', Plus, t('Добавить зону', 'Add band'), 'link', true) : ''}`
        : ''
    }</div>
    <div class="section converter">${block(t('Пересчёт давления', 'Pressure conversion'))}
    <div id="converted"></div></div>`;
  units.forEach((u) => bind('unit' + u, () => commit(changeUnit(p, u))));
  change('secondary', (v) => edit({ secondary: v as Project['secondary'] }));
  change('min', (v) => commit(range(p, parseNumber(v), p.max)));
  change('max', (v) => commit(range(p, p.min, parseNumber(v))));
  change('major', (v) => edit({ major: +v }));
  change('minor', (v) => edit({ minor: +v }));
  bind('toggle', () => edit({ arcs: !p.arcs }));
  if (p.arcs) {
    if ($('add'))
      bind('add', () =>
        commit(addZone(p), t('Для новой зоны нет свободного участка.', 'No space left for another band.')),
      );
    p.zones.forEach((_, i) => {
      for (const field of ['from', 'to', 'color'] as const)
        change(field + i, (v) => {
          const zones = p.zones.map((z, j) =>
            i === j ? { ...z, [field]: field === 'color' ? v : parseNumber(v) } : z,
          );
          commit(
            { ...p, zones },
            t(
              'Зоны должны быть в пределах шкалы и не пересекаться.',
              'Keep bands within the scale and avoid overlaps.',
            ),
          );
        });
      bind('delete' + i, () => edit({ zones: p.zones.filter((_, j) => i !== j) }));
    });
  }
  converter();
}
function converter() {
  if (!$('converted')) return;
  $('converted').innerHTML = units
    .filter((u) => u !== p.unit)
    .map(
      (u) =>
        `<div class="row"><span>${unitLabel(u, lang)}</span><strong>${number(convert(value(p), p.unit, u))}</strong></div>`,
    )
    .join('');
}
function casePanel(el: HTMLElement) {
  el.innerHTML = `<div class="section">
    ${select('diameter', t('Диаметр корпуса, мм', 'Case diameter, mm'), choices(diameters, p.diameter))}
    ${select('port', t('Расположение штуцера', 'Connection position'), opt('bottom', t('Радиальное, снизу', 'Radial, bottom'), p.port) + opt('back', t('Осевое, сзади', 'Axial, back'), p.port))}
    ${select('thread', t('Резьба штуцера', 'Thread designation'), choices(threads, p.thread))}
    </div><div class="section">
    <h2>${t('Отделка корпуса', 'Case finish')}</h2>
    <div class="swatches">${[t('Сталь', 'Steel'), t('Графит', 'Graphite'), t('Синий', 'Blue')].map((s, i) => `<button class="swatch" aria-pressed="${p.finish === ['steel', 'black', 'blue'][i]}" id="finish${i}"><i class="finish${i}"></i>${s}</button>`).join('')}</div>
    <p>${t('Модель вписана в окно. Диаметр меняет пропорции корпуса и штуцера. Обозначение резьбы войдёт в лист согласования.', 'The model fits the window. Diameter changes the proportions of the case and port. The sketch sheet includes the thread designation.')}</p>
    </div>`;
  change('diameter', (v) => edit({ diameter: +v }));
  change('port', (v) => edit({ port: v as Project['port'] }));
  change('thread', (v) => edit({ thread: v }));
  (['steel', 'black', 'blue'] as const).forEach((finish, i) => bind('finish' + i, () => edit({ finish })));
}
function designPanel(el: HTMLElement) {
  el.innerHTML = `<div class="section">
    ${select('dial', t('Фон циферблата', 'Dial finish'), opt('white', t('Белый', 'White'), p.dial) + opt('ivory', t('Слоновая кость', 'Ivory'), p.dial) + opt('black', t('Графит', 'Graphite'), p.dial))}
    <label class="row">${t('Цвет стрелки', 'Needle colour')}<input type="color" value="${p.hand}" id="hand"></label>
    </div><div class="section">
      <h2>${t('Надписи и логотип', 'Lettering and logo')}</h2>
      ${
        p.logo || p.tomPriborLogo
          ? `<div class="row"><img class="thumb" src="${p.logo || companyLogo}" alt="${p.logo ? '' : 'ТомПрибор'}">${button('clearLogo', X, t('Убрать логотип', 'Remove logo'), 'outlined', true)}</div>`
          : `<label>${t('Надпись над осью', 'Upper label')}<input id="brand" type="text" maxlength="20" value="${esc(p.brand)}"></label>`
      }
      ${button('logo', ImagePlus, t('Загрузить логотип', 'Import logo'), 'outlined', true)}
      ${p.logo || !p.tomPriborLogo ? button('restoreLogo', RotateCcw, t('Логотип «ТомПрибора»', 'Use TomPribor logo'), 'outlined', true) : ''}
      <p>${t('PNG или JPEG до 3 МБ. Логотип заменит верхнюю надпись и сохранится в файле проекта.', 'PNG or JPEG up to 3 MB. The logo replaces the upper label and is saved in the project file.')}</p>
      <label>${t('Надпись под шкалой', 'Lower label')}<input id="caption" type="text" maxlength="26" placeholder="${t('Например, линия 2', 'e.g. Line 2')}" value="${esc(p.caption)}"></label>
    </div>`;
  change('dial', (v) => edit({ dial: v as Project['dial'] }));
  change('hand', (hand) => edit({ hand }));
  if ($('brand')) change('brand', (brand) => edit({ brand }));
  change('caption', (caption) => edit({ caption }));
  bind('logo', () => $('logoFile').click());
  if ($('clearLogo')) bind('clearLogo', () => edit({
    logo: '', tomPriborLogo: false, brand: p.brand === initial.brand ? '' : p.brand,
  }));
  if ($('restoreLogo')) bind('restoreLogo', () => edit({ logo: '', tomPriborLogo: true }));
}
function popup(heading: string, body: string) {
  stop();
  dialog.innerHTML = `<div class="row"><h2 id="modalHeading">${heading}</h2>${button('close', X, t('Закрыть', 'Close'))}</div>${body}`;
  dialog.setAttribute('aria-labelledby', 'modalHeading');
  bind('close', () => dialog.close());
  if (!dialog.open) dialog.showModal();
}
function rename() {
  popup(
    t('Имя проекта', 'Project name'),
    `<input type="text" id="filename" aria-labelledby="modalHeading" value="${esc(p.name)}" maxlength="60">${button('apply', Check, t('Применить', 'Apply'), 'primary', true)}`,
  );
  input('filename').select();
  bind('apply', () => {
    const name = input('filename').value.trim();
    if (name) {
      dialog.close();
      edit({ name });
    }
  });
  input('filename').onkeydown = (e) => {
    if (e.key === 'Enter') $('apply').click();
  };
}
function action(id: string, i: IconNode, name: string, detail: string) {
  return `<button id="${id}" class="action">${icon(i, 21)}<span><b>${name}</b><small>${detail}</small></span>${icon(ChevronRight, 17)}</button>`;
}
function projectDialog() {
  popup(
    t('Проект', 'Project'),
    action('rename', Pencil, t('Переименовать', 'Rename'), esc(p.name)) +
      action(
        'save',
        Save,
        t('Сохранить проект', 'Save project'),
        t('Файл JSON для продолжения работы', 'Editable JSON file'),
      ) +
      action(
        'open',
        FolderOpen,
        t('Открыть файл', 'Open file'),
        t('Загрузить проект Gauge Studio', 'Load a Gauge Studio project'),
      ) +
      action(
        'new',
        FilePlus2,
        t('Новый проект', 'New project'),
        t('Текущий эскиз можно вернуть кнопкой «Отменить»', 'Use Undo to return to the current design'),
      ) +
      `<p>${stored ? t('Последний эскиз сохранён в этом браузере.', 'Last design saved in this browser.') : t('Скачайте файл проекта, чтобы не потерять работу.', 'Download your project to keep a copy.')}</p>
      <p class="about">${t('Gauge Studio разработан в ООО ТПК «ТомПрибор», Томск.', 'Gauge Studio is developed by TomPribor in Tomsk, Russia.')}
      ${external(site, 'tompribor.ru')} · ${external(repository, 'GitHub')}</p>`,
  );
  bind('rename', rename);
  bind('save', () => {
    dialog.close();
    downloadProject();
  });
  bind('open', () => {
    dialog.close();
    $('openFile').click();
  });
  bind('new', () => {
    dialog.close();
    tab = 0;
    commit({ ...structuredClone(initial), name: t('Новый манометр', 'New gauge') });
    fit();
  });
}
function exportDialog() {
  popup(
    t('Экспорт эскиза', 'Export sketch'),
    action(
      'svg',
      FileImage,
      t('Циферблат · SVG', 'Dial · SVG'),
      t('Векторная шкала без стрелки', 'Vector dial without the needle'),
    ) +
      action(
        'png',
        Download,
        t('Циферблат · PNG', 'Dial · PNG'),
        t('Со стрелкой, 1600 × 1600 пикселей', 'With needle, 1600 × 1600 pixels'),
      ) +
      (viewer
        ? action(
            'snapshot',
            Box,
            t('Модель · PNG', 'Model · PNG'),
            t('Текущий ракурс на прозрачном фоне', 'Current angle on transparent background'),
          )
        : '') +
      (viewer
        ? action(
            'glb',
            Move3d,
            t('3D-модель · GLB', '3D model · GLB'),
            t('Объёмный эскиз с текстурой шкалы', '3D sketch with embedded dial texture'),
          )
        : '') +
      action(
        'print',
        Printer,
        t('Лист согласования · PDF', 'Sketch sheet · PDF'),
        t('Печать или сохранение в PDF через браузер', 'Print or save to PDF in your browser'),
      ) +
      `<p>${note()}</p>`,
  );
  bind('svg', () => {
    dialog.close();
    download(new Blob([renderDial()], { type: 'image/svg+xml;charset=utf-8' }), 'dial.svg');
  });
  bind('png', () => {
    dialog.close();
    void raster().catch(fail);
  });
  if (viewer)
    bind('glb', async () => {
      $<HTMLButtonElement>('glb').disabled = true;
      try {
        const file = await viewer!.exportGLB(p);
        dialog.close();
        download(file, 'draft.glb');
      } catch {
        dialog.close();
        fail();
      }
    });
  if (viewer)
    bind('snapshot', async () => {
      dialog.close();
      try {
        if (mode === 'flat') setMode('3d');
        await viewer!.ready;
        viewer!.render();
        toPNG($<HTMLCanvasElement>('model'), 'model.png');
      } catch {
        fail();
      }
    });
  bind('print', () => {
    dialog.close();
    prepareSheet();
    window.print();
  });
}
function fail() {
  notify(
    t(
      'Не удалось создать файл. Проверьте настройки браузера.',
      'Could not create the file. Check your browser settings.',
    ),
  );
}
function download(blob: Blob, suffix: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = p.name.replace(/[^\p{L}\p{N} _.-]/gu, '_') + '-' + suffix;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function downloadProject() {
  download(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }), 'gauge.json');
}
async function readFile() {
  const inputFile = input('openFile'),
    file = inputFile.files?.[0];
  inputFile.value = '';
  if (!file) return;
  try {
    if (file.size > 760000) throw Error();
    const next = loadProject(await file.text());
    if (next.logo) {
      const img = new Image();
      img.src = next.logo;
      await img.decode();
      if (img.width > 900 || img.height > 360) throw Error();
    }
    stop();
    commit(next);
    fit();
    notify(t('Проект открыт', 'Project loaded'));
  } catch {
    notify(
      t('Файл не подходит. Выберите JSON из Gauge Studio.', 'Invalid file. Choose a Gauge Studio JSON file.'),
    );
  }
}
async function readLogo() {
  const file = input('logoFile').files?.[0];
  input('logoFile').value = '';
  if (!file) return;
  try {
    if (file.size > 3000000 || !['image/png', 'image/jpeg'].includes(file.type)) throw Error();
    const img = await createImageBitmap(file);
    const canvas = document.createElement('canvas'),
      s = Math.min(1, 640 / img.width, 230 / img.height);
    canvas.width = Math.max(1, Math.round(img.width * s));
    canvas.height = Math.max(1, Math.round(img.height * s));
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    img.close();
    edit({ logo: canvas.toDataURL('image/png'), tomPriborLogo: false });
  } catch {
    notify(t('Выберите PNG или JPEG до 3 МБ.', 'Choose a PNG or JPEG up to 3 MB.'));
  }
}
function toPNG(canvas: HTMLCanvasElement, name: string) {
  canvas.toBlob((b) => (b ? download(b, name) : fail()), 'image/png');
}
async function raster() {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(renderDial(true));
  await img.decode();
  const c = document.createElement('canvas');
  c.width = c.height = 1600;
  c.getContext('2d')!.drawImage(img, 0, 0);
  toPNG(c, 'dial.png');
}
function prepareSheet() {
  stop();
  let sheet = $('sheet');
  if (!sheet) {
    sheet = document.createElement('article');
    sheet.id = 'sheet';
    document.body.append(sheet);
  }
  const rows = [
    [t('Диапазон', 'Range'), number(p.min) + ' … ' + number(p.max) + ' ' + unit()],
    [t('Цена деления', 'Division value'), number(division(p)) + ' ' + unit()],
    [t('Вторая шкала', 'Secondary scale'), p.secondary ? unitLabel(p.secondary, lang) : t('Нет', 'None')],
    [
      t('Корпус', 'Case'),
      'Ø ' +
        p.diameter +
        ' ' +
        t('мм', 'mm') +
        ' · ' +
        { steel: t('сталь', 'steel'), black: t('графит', 'graphite'), blue: t('синий', 'blue') }[p.finish],
    ],
    [
      t('Штуцер', 'Connection'),
      (p.port === 'back' ? t('Осевой', 'Back') : t('Радиальный', 'Bottom')) + ' · ' + p.thread,
    ],
    [t('Положение стрелки', 'Simulated reading'), number(value(p)) + ' ' + unit()],
    [
      t('Цветовые зоны', 'Bands'),
      p.arcs && p.zones.length
        ? p.zones
            .map(
              (z) =>
                `<span class="band"><i style="background:${z.color}"></i>${number(z.from)}…${number(z.to)} ${unit()}</span>`,
            )
            .join(' ')
        : t('Нет', 'None'),
    ],
  ];
  sheet.innerHTML = `<b>Gauge Studio · ${t('Эскиз для согласования', 'Draft for review')}</b><h1>${esc(p.name)}</h1>${renderDial(true)}
    <table>${rows.map(([key, v]) => `<tr><th>${key}</th><td>${v}</td></tr>`).join('')}</table><p>${note()}</p>
    <footer>${t('Создано в Gauge Studio от «ТомПрибора»', 'Created in Gauge Studio by TomPribor')} · ${external(site,'tompribor.ru')}</footer>`;
}
mount();
