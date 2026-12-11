"use client";

import { useEffect } from "react";
import {
  THEME_COOKIE,
  THEME_MAX_AGE,
  encodeTheme,
  themeFromCouple,
  themeToCssVars,
} from "@/lib/theme";

/**
 * Renders nothing. Keeps the theme cookie + CSS variables in step with the
 * couple's saved colors, so the loading screen and the first paint of the next
 * visit use the right colors. (The root layout is not re-rendered on soft
 * navigation, so the variables are also applied to <body> right here.)
 */
export default function ThemeSync({
  couple,
}: {
  couple: Parameters<typeof themeFromCouple>[0];
}) {
  const theme = themeFromCouple(couple);
  const encoded = encodeTheme(theme);

  useEffect(() => {
    try {
      Object.entries(themeToCssVars(theme)).forEach(([k, v]) =>
        document.body.style.setProperty(k, v),
      );
      if (!document.cookie.split("; ").includes(`${THEME_COOKIE}=${encoded}`)) {
        document.cookie = `${THEME_COOKIE}=${encoded}; path=/; max-age=${THEME_MAX_AGE}; samesite=lax`;
      }
    } catch {
      // cookies blocked: the app still works, only the loader stays default
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded]);

  return null;
}
