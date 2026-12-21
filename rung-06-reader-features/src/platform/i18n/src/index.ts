/**
 * Every word the reader shows, in six languages, and the setting that chooses among them. Lifted
 * from the mono-repo's `@tutors/i18n` unchanged.
 *
 * `t(key)` looks the key up in the current locale, then in English, then gives back the key itself,
 * so a missing translation shows English rather than nothing. English is the catalogue the others
 * follow: `MessageKey` is its keys, so a component that asks for a key English lacks does not
 * type-check. The choice is a cookie, read once when the reader starts (`initLocaleFromCookie`,
 * from the root layout's load) and written by `setLocale`, which also sets the page's `lang`.
 *
 * The catalogues are carried whole, keys for later rungs included (see docs/the-preferences.md):
 * the same six files as upstream, rather than a trimmed copy each later rung has to grow again.
 */
import { rune } from "@tutors/runes";
import en, { type MessageKey } from "./messages/en.ts";
import fr from "./messages/fr.ts";
import de from "./messages/de.ts";
import it from "./messages/it.ts";
import es from "./messages/es.ts";
import ga from "./messages/ga.ts";

export const SUPPORTED_LOCALES = ["en", "fr", "de", "it", "es", "ga"] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
export type { MessageKey };

const messages: Record<SupportedLocale, Record<string, string>> = { en, fr, de, it, es, ga };

export const locale = rune<SupportedLocale>("en");

export function t(key: MessageKey): string {
  return messages[locale.value]?.[key] ?? messages.en[key] ?? key;
}

export function setLocale(newLocale: SupportedLocale) {
  locale.value = newLocale;
  if (typeof document !== "undefined") {
    document.cookie = `locale=${newLocale};path=/;max-age=31536000;SameSite=Lax`;
    document.documentElement.lang = newLocale;
  }
}

export function initLocaleFromCookie(cookieHeader?: string): SupportedLocale {
  if (!cookieHeader) return "en";
  const match = cookieHeader.match(/(?:^|;\s*)locale=([a-z]{2})/);
  if (match && SUPPORTED_LOCALES.includes(match[1] as SupportedLocale)) {
    return match[1] as SupportedLocale;
  }
  return "en";
}
