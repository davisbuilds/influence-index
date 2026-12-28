import type { InfluenceSource } from "./types";

export function uniqueSources(sources: InfluenceSource[]) {
  const seen = new Set<string>();
  return sources.filter(({ url }) => !seen.has(url) && seen.add(url));
}

export function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/(?<![\p{L}\p{N}])(\p{L})\.\s*(?=\p{L}(?![\p{L}\p{N}]))/gu, "$1")
    .replace(/(?<=\p{L})&(?=\p{L})/gu, "")
    .replace(/['‘’ʼ`]/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function surnameKey({ name, slug }: { name: string; slug: string }) {
  if (slug === "wright-brothers") return "Wright brothers";
  return `${name.split(" ").at(-1)} ${name}`;
}

export function compareHref(left: string, right?: string) {
  const query = new URLSearchParams({ left });
  if (right) query.set("right", right);
  return `/compare?${query}`;
}
