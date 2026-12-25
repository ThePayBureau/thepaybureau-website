import { defineCollection, z } from 'astro:content';

// One Markdown file per customer-visible release. The rules for writing one are
// in the README ("What's new posts"). The limits keep the title and summary
// usable as an email subject line and a search description.
const updates = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string().min(10).max(70),
    summary: z.string().min(40).max(160),
    /** The day the change reached production, not the day the post was written. */
    shipped: z.coerce.date(),
    /** Who it helps, e.g. "Bureau managers". */
    audience: z.string(),
    /** Set only when the feature needs a paid plan, e.g. "Unlimited and above". */
    plan: z.string().optional(),
  }),
});

export const collections = { updates };
