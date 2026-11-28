import type { CSSProperties } from 'react';
import { CORNER, intensity } from './engine';
import type { Color, Point } from './types';

type RGB = [number, number, number];
const HEX: Record<Color, RGB> = { red: [229, 72, 77], yellow: [245, 183, 0], green: [47, 163, 107], blue: [61, 123, 224] };
const NEUTRAL: RGB = [150, 146, 139];

const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;
const css = ([r, g, b]: RGB) => `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;

/**
 * הצבע של אדם לפי המיקום המדויק שלו: גוון מהפינות הקרובות (כולל מעברים בין צבעים),
 * ועוצמה לפי המרחק מהמרכז. קרוב למרכז הצבע דהוי, בפינה הוא מלא.
 */
export function blend(p: Point) {
  let sum = 0;
  let rgb: RGB = [0, 0, 0];
  (Object.keys(CORNER) as Color[]).forEach((c) => {
    const d = Math.hypot(p.x - CORNER[c].x, p.y - CORNER[c].y);
    const w = Math.max(0, 1 - d / 2.4) ** 3;
    sum += w;
    rgb = [0, 1, 2].map((i) => rgb[i] + HEX[c][i] * w) as RGB;
  });
  const hue: RGB = sum ? (rgb.map((v) => v / sum) as RGB) : NEUTRAL;
  const strength = Math.min(1, 0.15 + intensity(p) * 1.15);
  const c = mix(NEUTRAL, hue, strength);
  return { c: css(c), deep: css(mix(c, [20, 20, 24], 0.42)), soft: css(mix(c, [255, 255, 255], 0.82)), strength };
}

/** משתני הצבע לרכיב שמייצג אדם */
export function toneStyle(p: Point): CSSProperties {
  const b = blend(p);
  return { ['--c' as string]: b.c, ['--c-deep' as string]: b.deep, ['--c-soft' as string]: b.soft };
}

/** קואורדינטות במילים, ביחידות של המפה (100- עד 100) */
export function coords(p: Point) {
  const x = Math.round(p.x * 100);
  const y = Math.round(p.y * 100);
  const i = Math.round(intensity(p) * 100);
  return {
    x: `${x < 0 ? 'משימה' : x > 0 ? 'אנשים' : 'מאוזן'} ${Math.abs(x)}`,
    y: `${y > 0 ? 'יוזם' : y < 0 ? 'שקול' : 'מאוזן'} ${Math.abs(y)}`,
    i: `בולטות ${i}%`,
  };
}

/** צבע ביניים בין שני צבעי DISC. t=0 צבע א, t=1 צבע ב. soft מבהיר לרקע */
export function mixCss(a: Color, b: Color, t = 0.5, soft = 0) {
  const c = mix(HEX[a], HEX[b], t);
  return css(soft ? mix(c, [255, 255, 255], soft) : c);
}

/** צבע בודד בגוון רך, לרקע */
export const softCss = (c: Color, soft = 0.8) => css(mix(HEX[c], [255, 255, 255], soft));
export const solidCss = (c: Color) => css(HEX[c]);

const INK: RGB = [23, 24, 27];
const WHITE: RGB = [255, 255, 255];
const lum = ([r, g, b]: RGB) => {
  const f = (v: number) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a: RGB, b: RGB) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const parse = (c: string): RGB => (c.match(/\d+(\.\d+)?/g) ?? ['0', '0', '0']).slice(0, 3).map(Number) as RGB;

/**
 * צבע טקסט שקריא על הרקע הנתון: לבן או כהה, לפי היחס הגבוה יותר (WCAG).
 * מקבל מחרוזת rgb(...) כמו שהפונקציות בקובץ מחזירות.
 */
export function textOn(bg: string): string {
  const c = parse(bg);
  return contrast(c, WHITE) >= contrast(c, INK) ? '#ffffff' : '#17181b';
}

/**
 * רקע וטקסט שקריאים יחד (לפחות 4.5:1, AA לטקסט רגיל). אם הרקע בגבול, מכהים או מבהיר
 * אותו עד שהטקסט נקרא. מחזיר את הרקע המתוקן ואת צבע הטקסט.
 */
export function readable(bg: string): { bg: string; fg: string } {
  const c = parse(bg);
  const fgFor = (x: RGB) => (contrast(x, WHITE) >= contrast(x, INK) ? WHITE : INK);
  const at = (t: number, toward: RGB) => css(mix(c, toward, t) as RGB);
  if (contrast(c, fgFor(c)) >= 4.5) return { bg, fg: css(fgFor(c)) };
  // בדיקה לשני הכיוונים: הכהיה לשחור-כהה (טקסט לבן) או הבהרה ללבן (טקסט כהה), הקרוב ביותר לצבע המקורי
  for (let t = 0.01; t <= 1; t += 0.01) {
    const dark = mix(c, INK, t) as RGB;
    if (contrast(dark, WHITE) >= 4.6) return { bg: css(dark), fg: '#ffffff' };
    const light = mix(c, WHITE, t) as RGB;
    if (contrast(light, INK) >= 4.6) return { bg: css(light), fg: '#17181b' };
  }
  return { bg: at(1, INK), fg: '#ffffff' };
}
