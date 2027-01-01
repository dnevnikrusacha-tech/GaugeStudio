export const factors = { MPa: 1_000_000, bar: 100_000, kPa: 1_000, Pa: 1 };
export type Unit = keyof typeof factors;
export type Lang = 'ru' | 'en';
export const units = Object.keys(factors) as Unit[];
export const unitLabel = (u: Unit, lang: Lang) =>
  lang === 'en' ? u : { MPa: 'МПа', bar: 'бар', kPa: 'кПа', Pa: 'Па' }[u];
export const convert = (v: number, from: Unit, to: Unit) =>
  Number(((v * factors[from]) / factors[to]).toPrecision(12));
export const fmt = (n: number, lang: Lang, precision = 6) => {
  const s = String(Number(n.toFixed(precision)));
  return lang === 'ru' ? s.replace('.', ',') : s;
};
export function parseNumber(value: string) {
  const v = value.trim().replace(',', '.');
  return /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(v) ? Number(v) : NaN;
}
export const escape = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
export type Zone = { from: number; to: number; color: string };
export type Project = {
  version: 1;
  name: string;
  min: number;
  max: number;
  unit: Unit;
  secondary: Unit | '';
  major: number;
  minor: number;
  zones: Zone[];
  arcs: boolean;
  position: number;
  diameter: number;
  port: 'bottom' | 'back';
  thread: string;
  finish: 'steel' | 'black' | 'blue';
  dial: 'white' | 'black' | 'ivory';
  hand: string;
  brand: string;
  caption: string;
  logo: string;
  tomPriborLogo?: boolean;
};
export const initial: Project = {
  version: 1,
  name: 'Манометр 01',
  min: 0,
  max: 1.6,
  unit: 'MPa',
  secondary: '',
  major: 8,
  minor: 10,
  arcs: true,
  position: 0.6875,
  zones: [
    { from: 0.4, to: 1, color: '#10a378' },
    { from: 1.2, to: 1.6, color: '#ee493a' },
  ],
  diameter: 100,
  port: 'bottom',
  thread: 'М20×1,5',
  finish: 'steel',
  dial: 'white',
  hand: '#e13729',
  brand: 'ТОМПРИБОР',
  caption: '',
  logo: '',
  tomPriborLogo: true,
};
export const threads = ['М20×1,5', 'G 1/2', 'G 1/4', '1/2 NPT'];
export const diameters = [40, 50, 63, 100, 150, 160, 250];
export const value = (p: Project) => p.min + (p.max - p.min) * p.position;
export const division = (p: Project) => (p.max - p.min) / (p.major * p.minor);
export const fraction = (p: Project, n: number) => (n - p.min) / (p.max - p.min);
export function range(p: Project, min: number, max: number): Project {
  const remap = (v: number) => Number((min + (max - min) * fraction(p, v)).toFixed(8));
  return { ...p, min, max, zones: p.zones.map((z) => ({ ...z, from: remap(z.from), to: remap(z.to) })) };
}
export function changeUnit(p: Project, unit: Unit): Project {
  const adjust = (v: number) => convert(v, p.unit, unit);
  return {
    ...p,
    unit,
    secondary: p.secondary === unit ? p.unit : p.secondary,
    min: adjust(p.min),
    max: adjust(p.max),
    zones: p.zones.map((z) => ({ ...z, from: adjust(z.from), to: adjust(z.to) })),
  };
}
const color = (s: unknown) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
const text = (s: unknown, n: number) => typeof s === 'string' && s.length <= n && !/[\x00-\x1f]/.test(s);
export function valid(p: Project): boolean {
  return Boolean(
    p &&
    p.version === 1 &&
    text(p.name, 60) &&
    p.name.trim() &&
    text(p.brand, 20) &&
    text(p.caption, 26) &&
    units.includes(p.unit) &&
    (p.secondary === '' || (units.includes(p.secondary) && p.secondary !== p.unit)) &&
    Number.isFinite(p.min) &&
    Number.isFinite(p.max) &&
    p.min >= -1e9 &&
    p.max <= 1e9 &&
    p.max > p.min &&
    Number.isInteger(p.major) &&
    p.major >= 4 &&
    p.major <= 12 &&
    [1, 2, 4, 5, 10, 20].includes(p.minor) &&
    division(p) >= 0.00000000999 &&
    Number.isFinite(p.position) &&
    p.position >= 0 &&
    p.position <= 1 &&
    diameters.includes(p.diameter) &&
    threads.includes(p.thread) &&
    ['bottom', 'back'].includes(p.port) &&
    ['steel', 'black', 'blue'].includes(p.finish) &&
    ['white', 'black', 'ivory'].includes(p.dial) &&
    color(p.hand) &&
    typeof p.arcs === 'boolean' &&
    Array.isArray(p.zones) &&
    p.zones.length <= 6 &&
    p.zones.every(
      (z) =>
        z &&
        Number.isFinite(z.from) &&
        Number.isFinite(z.to) &&
        z.from >= p.min &&
        z.to <= p.max &&
        z.from < z.to &&
        color(z.color) &&
        !p.zones.some((b) => b !== z && z.from < b.to && z.to > b.from),
    ) &&
    (p.tomPriborLogo === undefined || typeof p.tomPriborLogo === 'boolean') &&
    typeof p.logo === 'string' &&
    (p.logo === '' ||
      (p.logo.length < 700000 && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(p.logo))),
  );
}
export function loadProject(s: string): Project {
  if (s.length > 750000) throw Error('size');
  const raw = JSON.parse(s);
  const p = Object.fromEntries(Object.keys(initial).map((k) => [k, raw[k]])) as Project;
  if (!valid(p)) throw Error('project');
  p.zones = p.zones.map(({ from, to, color }) => ({ from, to, color }));
  return p;
}
export function addZone(p: Project) {
  const sorted = [...p.zones].sort((a, b) => a.from - b.from);
  const gaps = [p.min, ...sorted.map((z) => z.to)].map((from, i) => ({ from, to: sorted[i]?.from ?? p.max }));
  const gap = gaps.sort((a, b) => b.to - b.from - (a.to - a.from))[0];
  return { ...p, arcs: true, zones: [...p.zones, { ...gap, color: '#f3b12c' }] };
}
