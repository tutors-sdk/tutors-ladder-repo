---
icon:
  type: mdi:translate
  color: "#6B49A5"
---

# Internationalisation

Every word the program shows is a key, looked up in the reader's language. The hard part is keeping the catalogues honest.

## Two words

**Internationalisation** (often i18n: an i, eighteen letters, an n) is the work done once in the code so that it *can* be shown in any language: no words written into components, dates and numbers formatted for a place, layouts that survive a longer word. **Localisation** (l10n) is the work done per language: the translations themselves, and the conventions of a place. This rung does the first in code and carries the second as data.

## Message catalogues

The usual shape is a catalogue per language: a map from a stable key to the words.

```ts
// messages/en.ts                          // messages/ga.ts
"nav.layout.theme": "Theme",               "nav.layout.theme": "Téama",
```

Components never hold words. They ask for a key, `t("nav.layout.theme")`, and the current language answers. The key is a contract between the code and the translators: renaming one breaks every catalogue at once, so keys are named by where they are used, not by what the English says.

On this rung the catalogues are in `src/platform/i18n/src/messages/`, six files of 433 keys each. `t(key)` looks the key up in the current language, then in English, then gives back the key itself. English is the catalogue the others follow, and the type `MessageKey` is its keys, so asking for a key English lacks does not type-check.

## The fallback hides mistakes

Falling back to English is kind to the reader and unkind to the maintainer. A missing Irish message shows English, so no page is ever blank and nobody notices. That is why Rule 0022 exists: every catalogue must hold exactly English's keys, none empty, and every key the source asks for must be in English. Without a test like this, catalogues drift apart a key at a time.

## The language belongs to the page too

Choosing a language does three things here (`setLocale` in `src/platform/i18n/src/index.ts`): it changes the labels, it writes a `locale` cookie so the choice survives a visit, and it sets `lang` on the page's root element. The last is easy to forget and matters: a screen reader chooses its voice from `lang`, so French labels under `lang="en"` are read with English pronunciation. Rule 0023 checks all three.

## What a catalogue does not solve

A key-to-string map is the simplest form, and it has limits worth knowing:

- **Plurals.** English has two forms (one item, two items). Irish has five. A single string per key cannot express that; formats such as ICU MessageFormat can.
- **Word order.** "3 of 10" may need its numbers the other way round. Messages take placeholders, never concatenated fragments.
- **Dates, numbers and sorting** follow a place, not only a language. Browsers provide `Intl.DateTimeFormat`, `Intl.NumberFormat` and `Intl.Collator` for this.
- **Text you do not own.** Some words on this rung's pages are still English in every language, because the code it lifted writes them as literals or the course model writes them. `docs/the-preferences.md` lists them, and each is reported upstream.

## Read further

- W3C Internationalization Activity, "Language tags in HTML and XML" and the other articles on w3.org/International.
- Unicode Common Locale Data Repository (CLDR), its plural rules in particular.
- MDN Web Docs, the `Intl` reference.
- ECMA-402, *ECMAScript Internationalization API Specification*.
