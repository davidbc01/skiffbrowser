// UTM link builder. Everything happens in the panel: nothing is sent anywhere.

import { t } from "./i18n";
import { normalizeUrl } from "./spaces";

export type UtmFields = {
  url: string;
  source: string;
  medium: string;
  campaign: string;
  term: string;
  content: string;
};

export const EMPTY_UTM: UtmFields = {
  url: "",
  source: "",
  medium: "",
  campaign: "",
  term: "",
  content: "",
};

const STORAGE_KEY = "utmLast";

// The last values used, without the URL: the same campaign usually goes on many links
export async function loadLastUtm(): Promise<UtmFields> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return { ...EMPTY_UTM, ...(data[STORAGE_KEY] as Partial<UtmFields> | undefined), url: "" };
}

export async function saveLastUtm(fields: UtmFields): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: { ...fields, url: "" } });
}

// Spaces become hyphens, so the values stay readable in the analytics reports.
// Upper and lower case are kept: analytics tools treat them as different values.
const clean = (value: string) => value.trim().replace(/\s+/g, "-");

// Adds the UTM parameters to the URL. Other parameters and the #fragment are kept,
// and any utm_* that was already there is replaced.
export function buildUtmUrl(fields: UtmFields): string {
  const base = fields.url.trim();
  if (!base) throw new Error(t("errUtmNoUrl"));

  let url: URL;
  try {
    url = new URL(normalizeUrl(base));
  } catch {
    throw new Error(t("errInvalidUrl"));
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error(t("errInvalidUrl"));

  const source = clean(fields.source);
  const medium = clean(fields.medium);
  const campaign = clean(fields.campaign);
  if (!source || !medium || !campaign) throw new Error(t("errUtmMissing"));

  const optional = { utm_term: clean(fields.term), utm_content: clean(fields.content) };
  url.searchParams.set("utm_source", source);
  url.searchParams.set("utm_medium", medium);
  url.searchParams.set("utm_campaign", campaign);
  for (const [key, value] of Object.entries(optional)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }

  return url.href;
}

// For the live preview: an empty string while the form is incomplete
export function previewUtmUrl(fields: UtmFields): string {
  try {
    return buildUtmUrl(fields);
  } catch {
    return "";
  }
}