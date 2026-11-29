// Alternatives data (data/alternatives/<category>.json) and the rule for which pages are published.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

export type Product = {
  host?: string; name: string; category: string; checked?: string; does?: string; cells?: string[]; sources?: string[];
  /** Per cell: the verified quote and the page it's on; null for "Not shown" or no recorded quote. */
  evidence?: ({ quote: string; source: string } | null)[];
  ours?: boolean; unchecked?: boolean; uncheckedWhy?: string;
};
export type CoMentions = { asked: number; named: number; engines: string; date: string; counts: Record<string, number> };
export type AltPage = { host: string; alternatives: string[]; coMentions?: CoMentions };
export type Data = { categories: Record<string, { name: string; columns: string[]; description?: string }>; products: Record<string, Product>; pages: AltPage[] };

let cached: Data | null = null;

/**
 * Every category file merged into one shape, read once per build process: thousands of pages call
 * this, and re-reading the files for each would make the build grow with the square of the data.
 */
export function data(): Data {
  if (cached) return cached;
  const dir = path.join(process.cwd(), 'data', 'alternatives');
  const d: Data = { categories: {}, products: {}, pages: [] };
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const { slug, products = {}, pages = [], ...category } = JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
    d.categories[slug] = category;
    Object.assign(d.products, products);
    d.pages.push(...pages);
  }
  return (cached = d);
}

/** A product key is its host, or host#category for a site listed in a second category. */
export const hostOf = (key: string, d: Data) => d.products[key]?.host || key.split('#')[0];

/**
 * A product counts as checked when its facts were extracted and at least half its cells say something
 * other than "Not shown": a row of blanks adds nothing to the comparison.
 */
export const isChecked = (p?: Product) =>
  Boolean(p && !p.unchecked && p.cells && p.cells.filter((c) => c !== 'Not shown').length * 2 >= p.cells.length);

/** Why a tool isn't compared, in plain words for the page (the stored reason is from the crawl log). */
export function notComparedWhy(p?: Product) {
  const why = p?.uncheckedWhy ?? '';
  if (/javascript/i.test(why)) return 'its pages show almost no text to our crawler';
  if (/robots/i.test(why)) return 'it asks crawlers like ours not to read it';
  if (/refused|turned away|403/i.test(why)) return 'its site turned our crawler away';
  if (/fetch failed|timed out|unreachable/i.test(why)) return 'its site didn’t respond when we checked';
  return 'its pages didn’t give enough to check';
}

/** Published only with the tool itself checked and at least 3 checked alternatives (no thin pages). */
export const MIN_CHECKED = 3;
export const publishable = (page: AltPage, d: Data) =>
  isChecked(d.products[page.host]) && page.alternatives.filter((k) => isChecked(d.products[k])).length >= MIN_CHECKED;

/** Hosts of every published alternatives page. */
export const publishedPages = (d: Data = data()) => d.pages.filter((p) => publishable(p, d));
