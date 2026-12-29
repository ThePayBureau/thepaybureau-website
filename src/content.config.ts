import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One Markdown file per customer-visible release. The rules for writing one are
// in the README ("What's new posts"). The limits keep the title and summary
// usable as an email subject line and a search description.
const updates = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/updates' }),
  schema: z.object({
    title: z.string().min(10).max(70),
    summary: z.string().min(40).max(160),
    /** The day the change reached production, not the day the post was written. */
    shipped: z.coerce.date(),
    /** Who it helps, e.g. "Bureau managers". */
    audience: z.string(),
    /** Set only when the feature needs a paid plan, e.g. "Paid plans". */
    plan: z.string().optional(),
  }),
});

// Blog posts: practical articles for payroll bureaux. Rules in the README ("Blog posts").
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().min(10).max(70),
    summary: z.string().min(40).max(160),
    published: z.coerce.date(),
    /** Position among posts published on the same day. */
    order: z.number().default(0),
  }),
});

export const collections = { updates, blog };
