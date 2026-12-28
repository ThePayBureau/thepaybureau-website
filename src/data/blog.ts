import { getCollection, type CollectionEntry } from 'astro:content';

type Post = CollectionEntry<'blog'>;

// Newest first; posts published on the same day follow their `order`.
const byNewest = (a: Post, b: Post) =>
  b.data.published.getTime() - a.data.published.getTime() || a.data.order - b.data.order;

/**
 * The posts whose `published` day has arrived in London, newest first. A post
 * dated later is left out of the build completely: no page, no link, no sitemap
 * entry. `.github/workflows/publish-blog.yml` rebuilds the site on its day.
 * Set BLOG_SHOW_ALL=1 on your own computer to see the waiting posts too.
 */
export async function livePosts(): Promise<Post[]> {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());
  const showAll = process.env.BLOG_SHOW_ALL === '1';
  const posts = await getCollection(
    'blog',
    ({ data }) => showAll || data.published.toISOString().slice(0, 10) <= today,
  );
  return posts.sort(byNewest);
}
