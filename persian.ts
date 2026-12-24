const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function toPersianDigits(input: number | string): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function formatNumberFa(num: number): string {
  return toPersianDigits(Math.round(num).toLocaleString("en-US").replace(/,/g, "٬"));
}

export function formatTimeFa(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe - Math.floor(safe)) * 10);
  const mm = mins < 10 ? `0${mins}` : `${mins}`;
  const ss = secs < 10 ? `0${secs}` : `${secs}`;
  return toPersianDigits(`${mm}:${ss}.${tenths}`);
}

export function formatShortTimeFa(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const mm = mins < 10 ? `0${mins}` : `${mins}`;
  const ss = secs < 10 ? `0${secs}` : `${secs}`;
  return toPersianDigits(`${mm}:${ss}`);
}

/**
 * Normalizes Persian keyboard variants (Arabic ي/ك/ة, non-breaking space, tatweel)
 * while intentionally preserving ZWNJ (\u200C) so compound words are never forced glued together.
 */
export function normalizePersianText(
  text: string,
  options: { normalizeArabicChars?: boolean } = {}
): string {
  let out = text.replace(/\u00A0/g, " "); // normalize NBSP to normal space
  if (options.normalizeArabicChars !== false) {
    out = out
      .replace(/\u064A/g, "\u06CC") // ي -> ی
      .replace(/\u0649/g, "\u06CC") // ى -> ی
      .replace(/\u0643/g, "\u06A9") // ك -> ک
      .replace(/\u0629/g, "\u0647") // ة -> ه
      .replace(/\u0640/g, ""); // tatweel
  }
  return out;
}

/**
 * Splits a Persian passage into race words cleanly while preserving punctuation attached to words.
 */
export function tokenizePassage(passage: string): string[] {
  return passage
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

/**
 * Compares typed input against a target Persian word.
 * When `relaxedZwnj` is enabled, any half-space (\u200C) in the target word accepts
 * EITHER a true half-space (\u200C) OR a regular space (" ") — so users can naturally
 * type "آسمان ها" or "می گذرد" without ever being forced to glue words together.
 */
export function compareWordInput(
  typedRaw: string,
  targetRaw: string,
  settings: { normalizeArabicChars: boolean; relaxedZwnj: boolean }
): {
  isExact: boolean;
  isPrefix: boolean;
  matchedCount: number;
  firstErrorIndex: number;
  normalizedTarget: string;
  normalizedTyped: string;
} {
  const normOpts = {
    normalizeArabicChars: settings.normalizeArabicChars,
  };
  const typedNoLeading = typedRaw.replace(/^\s+/, "");
  const normalizedTyped = normalizePersianText(typedNoLeading, normOpts);
  const normalizedTarget = normalizePersianText(targetRaw, normOpts);

  let matchedCount = 0;
  let firstErrorIndex = -1;
  const maxCheck = Math.min(normalizedTyped.length, normalizedTarget.length);

  for (let i = 0; i < maxCheck; i++) {
    const tChar = normalizedTyped[i];
    const gChar = normalizedTarget[i];

    const isZwnjMatch =
      gChar === "\u200C" &&
      (tChar === "\u200C" || (settings.relaxedZwnj && tChar === " "));

    if (tChar === gChar || isZwnjMatch) {
      matchedCount++;
    } else {
      firstErrorIndex = i;
      break;
    }
  }

  if (firstErrorIndex === -1 && normalizedTyped.length > normalizedTarget.length) {
    firstErrorIndex = normalizedTarget.length;
  }

  const isPrefix = firstErrorIndex === -1 && normalizedTyped.length <= normalizedTarget.length;
  const isExact = firstErrorIndex === -1 && normalizedTyped.length === normalizedTarget.length;

  return {
    isExact,
    isPrefix,
    matchedCount,
    firstErrorIndex,
    normalizedTarget,
    normalizedTyped,
  };
}

/**
 * Checks if a word contains a Persian half-space (ZWNJ).
 */
export function hasHalfSpace(word: string): boolean {
  return word.includes("\u200C");
}

/**
 * Returns a human-friendly label for an expected character in error tooltips
 * (so invisible ZWNJ is never rendered blank).
 */
export function describeExpectedChar(
  char: string | undefined,
  relaxedZwnj: boolean
): string {
  if (char === undefined) return "پایان کلمه (فاصله)";
  if (char === "\u200C") {
    return relaxedZwnj ? "فاصله یا نیم‌فاصله" : "نیم‌فاصله";
  }
  if (char === " ") return "فاصله";
  return char;
}

/**
 * Returns a human-friendly version of a word where ZWNJ is highlighted with a subtle middle dot
 * only for strict-mode coaching hints.
 */
export function visualizeHalfSpace(word: string): string {
  return word.replace(/\u200C/g, "·");
}
