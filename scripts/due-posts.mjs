// Prints the file name of every blog post that is due by London's date but is
// not on the website yet. Used by .github/workflows/publish-blog.yml.
import { readdir, readFile } from 'node:fs/promises';

const site = process.env.SITE ?? 'https://www.bureauflow.co.uk';
const today =
  process.env.TODAY ??
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());
const folder = new URL('../src/content/blog/', import.meta.url);

for (const file of await readdir(folder)) {
  if (!file.endsWith('.md')) continue;
  const text = await readFile(new URL(file, folder), 'utf8');
  const published = text.match(/^published: (\d{4}-\d{2}-\d{2})\s*$/m)?.[1];
  if (!published) throw new Error(`${file} has no published date`);
  if (published > today) continue;
  const slug = file.slice(0, -3);
  const { status } = await fetch(`${site}/blog/${slug}`, { cache: 'no-store' });
  if (status === 404) console.log(slug);
  else if (status !== 200) throw new Error(`/blog/${slug} answered ${status}`);
}
