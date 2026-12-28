import type { CollectionEntry } from 'astro:content';

type Post = CollectionEntry<'blog'>;

// Newest first; posts published on the same day follow their `order`.
export const byNewest = (a: Post, b: Post) =>
  b.data.published.getTime() - a.data.published.getTime() || a.data.order - b.data.order;
