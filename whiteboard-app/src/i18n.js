// Board languages. English is the source and the fallback; the others live in ./locales
// and are downloaded only when used. Excalidraw brings its own translations for the
// drawing tools, picked with the `excalidraw` code.
import en from "./locales/en.json";
import { readHashParams } from "./hash.js";

export const LANGUAGES = [
  { code: "en", label: "English", excalidraw: "en" },
  { code: "de", label: "Deutsch", excalidraw: "de-DE", load: () => import("./locales/de.json") },
  { code: "es", label: "Español", excalidraw: "es-ES", load: () => import("./locales/es.json") },
  { code: "ja", label: "日本語", excalidraw: "ja-JP", load: () => import("./locales/ja.json") },
  { code: "pt", label: "Português", excalidraw: "pt-BR", load: () => import("./locales/pt.json") },
  { code: "ru", label: "Русский", excalidraw: "ru-RU", load: () => import("./locales/ru.json") },
  { code: "uk", label: "Українська", excalidraw: "uk-UA", load: () => import("./locales/uk.json") },
];

const LANG_KEY = "wd-lang"; // js/consent.js reads this too

const find = (code) => LANGUAGES.find((l) => l.code === code);

let current = LANGUAGES[0];
let strings = en;

// The language of the page that linked here (#lang=ja) wins, then the last one used or
// picked in the menu, then the browser's own preferences in order.
export function preferredLanguage() {
  let saved = null;
  try { saved = localStorage.getItem(LANG_KEY); } catch { /* storage blocked */ }
  const wanted = [readHashParams().lang, saved, ...(navigator.languages || [navigator.language])];
  for (const value of wanted) {
    const match = value && find(String(value).toLowerCase().split("-")[0]);
    if (match) return match.code;
  }
  return "en";
}

export async function loadLanguage(code) {
  const next = find(code) || LANGUAGES[0];
  try {
    strings = next.load ? (await next.load()).default : en;
    current = next;
  } catch {
    strings = en; // the file couldn't be downloaded
    current = LANGUAGES[0];
  }
  return current.code;
}

export function rememberLanguage(code) {
  try { localStorage.setItem(LANG_KEY, code); } catch { /* storage blocked */ }
}

export function currentLanguage() {
  return current;
}

export function t(key, values) {
  const text = strings[key] ?? en[key] ?? key;
  return values ? text.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "") : text;
}

// Boards are stored with the English default title, so it follows the language.
export const DEFAULT_TITLE = "Untitled board";
export function boardTitle(title) {
  return !title || title === DEFAULT_TITLE ? t("untitled") : title;
}

export function templateGroup(name) {
  return strings.templateGroups?.[name] ?? name;
}

export function templateText(template) {
  const [title, description] = strings.templateTitles?.[template.slug] ?? [template.title, template.description];
  return { title, description };
}

// Text drawn on the board, for the templates that have a translation.
export function translateSkeleton(slug, skeleton) {
  const words = strings.templateContent?.[slug];
  if (!words) return skeleton;
  const swap = (text) => words[text] ?? text;
  return skeleton.map((el) => ({
    ...el,
    ...(el.text ? { text: swap(el.text) } : null),
    ...(el.label ? { label: { ...el.label, text: swap(el.label.text) } } : null),
  }));
}
