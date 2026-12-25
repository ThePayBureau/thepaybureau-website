import type { CollectionEntry } from 'astro:content';

type Update = CollectionEntry<'updates'>;

export const newestFirst = (a: Update, b: Update) =>
  b.data.shipped.getTime() - a.data.shipped.getTime();

// Dates in front matter are parsed as UTC midnight, so format them in UTC too.
export const formatDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
