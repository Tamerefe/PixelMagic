/**
 * Hijri (Islamic) calendar lookups using the browser's built-in Umm al-Qura
 * calendar. Its dates match the Diyanet calendar for Bayrams and Kandils;
 * lunar sighting can still shift a holiday by a day in some years.
 */

const fmt = (() => {
  for (const cal of ['islamic-umalqura', 'islamic-civil', 'islamic']) {
    const f = new Intl.DateTimeFormat(`en-u-ca-${cal}-nu-latn`, { day: 'numeric', month: 'numeric', year: 'numeric' });
    if (f.resolvedOptions().calendar === cal) return f;
  }
  return null;
})();

export interface HijriDate {
  year: number;
  month: number;
  day: number;
}

export function toHijri(d: Date): HijriDate | null {
  if (!fmt) return null;
  const parts = fmt.formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

const cache = new Map<string, Date[]>();

/**
 * Gregorian dates in `year` that fall on Hijri month/day (then weekday-adjusted
 * and offset). Usually one date; occasionally two, because the Hijri year is
 * about 11 days shorter than the Gregorian one.
 */
export function hijriToGregorian(year: number, month: number, day: number, weekday?: number, offset = 0): Date[] {
  const key = `${year}|${month}|${day}|${weekday ?? ''}|${offset}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const out: Date[] = [];
  // Scan a little past both ends so weekday/offset shifts across New Year are caught.
  for (let d = new Date(year - 1, 11, 1); d < new Date(year + 1, 1, 1); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const h = toHijri(d);
    if (!h || h.month !== month || h.day !== day) continue;
    let base = d;
    if (weekday !== undefined) while (base.getDay() !== weekday) base = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1);
    const final = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
    if (final.getFullYear() === year && !out.some((x) => x.getTime() === final.getTime())) out.push(final);
  }
  cache.set(key, out);
  return out;
}
