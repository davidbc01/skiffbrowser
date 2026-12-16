// Thin wrapper around chrome.i18n. Messages live in extension/_locales/<lang>/messages.json

export function t(key: string, ...substitutions: (string | number)[]): string {
  return chrome.i18n.getMessage(key, substitutions.map(String)) || key;
}

// Picks the singular or plural message depending on the count; the count is passed as $1
export function tn(count: number, one: string, many: string): string {
  return t(count === 1 ? one : many, count);
}

// Fills every element marked with data-i18n (text) or data-i18n-placeholder (placeholder)
export function applyTranslations(): void {
  document.documentElement.lang = chrome.i18n.getUILanguage();

  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n!);
  });

  document
    .querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-i18n-placeholder]")
    .forEach((el) => {
      el.placeholder = t(el.dataset.i18nPlaceholder!);
    });
}