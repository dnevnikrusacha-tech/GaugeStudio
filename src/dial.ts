import { convert, escape, fmt, fraction, unitLabel, type Lang, type Project } from './model.ts';

export const degrees = (fraction: number) => -135 + 270 * fraction;
const xy = (f: number, r: number) => {
  const t = (degrees(f) * Math.PI) / 180;
  return [500 + Math.sin(t) * r, 500 - Math.cos(t) * r].map((n) => n.toFixed(3));
};
const point = (f: number, r: number) => xy(f, r).join(' ');
function label(
  str: string,
  x: string | number,
  y: string | number,
  size: number,
  color: string,
  width: number,
  weight = 500,
) {
  const fit = Math.min(size, width / (Array.from(str).length * 0.61));
  return `<text x="${x}" y="${y}" dy=".34em" text-anchor="middle" fill="${color}" font-family="Arial, sans-serif" font-weight="${weight}" font-size="${fit}">${escape(str)}</text>`;
}
function tickLabel(v: number, lang: Lang) {
  if (v !== 0 && (Math.abs(v) < 1e-5 || Math.abs(v) >= 1e6)) {
    const s = v
      .toExponential(3)
      .replace(/\.?0+e/, 'e')
      .replace('e+', 'e');
    return lang === 'ru' ? s.replace('.', ',') : s;
  }
  return fmt(v, lang, 8);
}
export function hand(p: Project) {
  return `<g transform="rotate(${degrees(p.position)} 500 500)">
  <path d="M496 79L504 79L516 490H484Z" fill="${p.hand}"/>
  <path d="M483 500H517L530 598Q500 609 470 598Z" fill="#22282f"/>
  <circle cx="500" cy="500" r="41" fill="#202327" stroke="#61666a" stroke-width="4"/>
  <circle cx="500" cy="500" r="12" fill="#b5bbc0" /></g>`;
}
export function face(p: Project, lang: Lang, needle = false, companyLogo = '') {
  const bg = { white: '#fcfcfa', ivory: '#f6edce', black: '#191e26' }[p.dial];
  const ink = p.dial === 'black' ? '#f7f8fa' : '#14191f';
  const blue = p.dial === 'black' ? '#93c4ff' : '#24599c';
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1600" viewBox="0 0 1000 1000">
  <title>${escape(p.name)} · ${lang === 'ru' ? 'Эскиз' : 'Draft'}</title>
  <desc>Gauge Studio by TomPribor · ТомПрибор · https://tompribor.ru/</desc>
  <circle cx="500" cy="500" r="500" fill="${bg}"/>`,
  ];
  if (p.arcs)
    for (const z of p.zones) {
      const a = fraction(p, z.from),
        b = fraction(p, z.to);
      svg.push(
        `<path d="M${point(a, 464)}A464 464 0 ${b - a > 2 / 3 ? 1 : 0} 1 ${point(b, 464)}" fill="none" stroke="${z.color}" stroke-width="24"/>`,
      );
    }
  const lines = ['', '', ''];
  const count = p.major * p.minor;
  for (let i = 0; i <= count; i++) {
    const f = i / count;
    const type = i % p.minor === 0 ? 2 : (2 * i) % p.minor === 0 ? 1 : 0;
    lines[type] += `M${point(f, 446)}L${point(f, [416, 401, 380][type])} `;
  }
  lines.forEach((s, i) => svg.push(`<path d="${s}" stroke="${ink}" stroke-width="${[3, 4.7, 7][i]}"/>`));
  const values = Array.from({ length: p.major + 1 }, (_, i) => p.min + ((p.max - p.min) * i) / p.major);
  const numbers = (texts: string[], radius: number, size: number, color: string) => {
    const longest = Math.max(...texts.map((v) => v.length));
    const maxWidth = Math.min(145, (radius * 4.55) / p.major);
    const font = Math.min(size, maxWidth / (longest * 0.53));
    texts.forEach((str, i) => {
      const [x, y] = xy(i / p.major, radius);
      svg.push(label(str, x, y, font, color, maxWidth, 600));
    });
  };
  numbers(
    values.map((n) => tickLabel(n, lang)),
    313,
    62,
    ink,
  );
  if (p.secondary) {
    const secondary = p.secondary;
    numbers(
      values.map((n) => tickLabel(convert(n, p.unit, secondary), lang)),
      217,
      37,
      blue,
    );
    svg.push(label(unitLabel(secondary, lang), 500, 728, 34, blue, 150, 600));
  }
  svg.push(label(unitLabel(p.unit, lang), 500, 658, 60, ink, 205, 600));
  if (p.logo)
    svg.push(
      `<image href="${p.logo}" x="400" y="349" width="200" height="74" preserveAspectRatio="xMidYMid meet"/>`,
    );
  else if (p.tomPriborLogo && companyLogo) {
    const w = p.secondary ? 216 : 286;
    const cy = p.secondary ? 383 : 344;
    if (p.dial === 'black')
      svg.push(`<rect x="${490-w/2}" y="${cy-27}" width="${w+20}" height="54" rx="8" fill="#fcfcfa"/>`);
    svg.push(`<image href="${companyLogo}" x="${500-w/2}" y="${cy-22}" width="${w}" height="44" preserveAspectRatio="xMidYMid meet"/>`);
  } else if (p.brand) {
    const height = p.secondary ? 380 : 346;
    svg.push(label(p.brand, 500, height, 35, ink, p.secondary ? 203 : 249, 700));
  }
  if (p.caption) svg.push(label(p.caption, 500, 798, 32, ink, 308));
  if (needle) svg.push(hand(p));
  return svg.join('') + '</svg>';
}
