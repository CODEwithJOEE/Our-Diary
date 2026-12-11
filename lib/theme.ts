import type { CSSProperties } from "react";

// Theme colors live in the database (per couple), but the loading screen and
// the very first paint need them BEFORE any data arrives. So the colors are
// mirrored in a small cookie that the root layout can read instantly.

export const THEME_COOKIE = "od_theme";
export const THEME_MAX_AGE = 60 * 60 * 24 * 365;

export interface Theme {
  bg: string;
  card: string;
  text: string;
  primary: string;
}

export const DEFAULT_THEME: Theme = {
  bg: "#FAF7F2",
  card: "#FFFFFF",
  text: "#2D3436",
  primary: "#E17055",
};

const HEX = /^#[0-9a-fA-F]{6}$/;

export function themeFromCouple(
  couple:
    | {
        bg_color?: string | null;
        card_color?: string | null;
        text_color?: string | null;
        primary_color?: string | null;
      }
    | null
    | undefined,
): Theme {
  const pick = (value: string | null | undefined, fallback: string) =>
    value && HEX.test(value) ? value : fallback;
  return {
    bg: pick(couple?.bg_color, DEFAULT_THEME.bg),
    card: pick(couple?.card_color, DEFAULT_THEME.card),
    text: pick(couple?.text_color, DEFAULT_THEME.text),
    primary: pick(couple?.primary_color, DEFAULT_THEME.primary),
  };
}

// "FAF7F2-FFFFFF-2D3436-E17055"
export function encodeTheme(t: Theme): string {
  return [t.bg, t.card, t.text, t.primary]
    .map((c) => c.replace("#", "").toUpperCase())
    .join("-");
}

export function decodeTheme(value: string | undefined): Theme | null {
  if (!value) return null;
  const parts = value.split("-");
  if (parts.length !== 4 || !parts.every((p) => /^[0-9a-fA-F]{6}$/.test(p))) {
    return null; // never trust a cookie: ignore anything malformed
  }
  const [bg, card, text, primary] = parts.map((p) => `#${p.toUpperCase()}`);
  return { bg, card, text, primary };
}

export function themeToCssVars(t: Theme): CSSProperties {
  return {
    "--theme-bg": t.bg,
    "--theme-card": t.card,
    "--theme-text": t.text,
    "--theme-primary": t.primary,
  } as CSSProperties;
}
