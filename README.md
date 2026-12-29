# BureauFlow website

Marketing website for **BureauFlow**, practice management software for UK payroll bureaux, operated by BureauFlow Limited (registered in England and Wales, company number 17378706).

Built with [Astro](https://astro.build) as a static site, deployed on Vercel.

## Commands

| Command | Action |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start the local dev server at `localhost:4321` |
| `npm run build` | Build the production site to `./dist/` |
| `npm run preview` | Preview the production build locally |

## Structure

- `src/pages/`: 12 standalone pages plus the 404, the "What's new" list and post pages in `src/pages/updates/`, and the blog in `src/pages/blog/`. There is no shared layout, so header, footer and meta tag changes must be made on every page.
- `src/content/updates/`: "What's new" posts, one Markdown file per release.
- `src/content/blog/`: blog posts, one Markdown file each.
- `public/assets/`: styles, scripts, fonts and images, served as they are. Keep the `is:inline` attributes on script tags so Astro does not bundle them.
- `public/bureauflow-*` and `favicon.ico`: brand files kept at their existing addresses.
- `reference/`: content archive of previous versions of the site (not built or shipped).

## Notes

- **No analytics.** The Cookies page says the website uses no visitor analytics. Do not add Vercel Web Analytics, Speed Insights or any tracker without changing that page and the Privacy Policy first.
- **Security headers** are set in `vercel.json`. The Content Security Policy only allows this site's own script files and requests to `api.web3forms.com`. Inline scripts, or any new outside script, font, image or embed, will be blocked until the policy allows them. `npm run preview` does not send these headers, so check changes on a Vercel preview.
- **Legal pages** (terms, privacy, dpa, anti-bribery, cookies) show an "Effective from" date under the heading. Update it whenever the wording changes.
- **Enquiry form.** `/contact` posts to Web3Forms. The access key in `src/pages/contact.astro` is public by design. The destination mailbox is set in the Web3Forms account and should be support@bureauflow.co.uk. Automated tests must intercept `api.web3forms.com`, or they will send real emails.
- The site address is set in `astro.config.mjs`; keep the `Sitemap:` line in `public/robots.txt` in step with it.

## What's new posts

Add one Markdown file to `src/content/updates/` for each release a customer would notice. Merging it publishes it.

- Only significant improvements a customer would notice. Keep it short and lead with the benefit: the problem first, then what changed, then how to use it. Use the names shown in the app.
- Before publishing, check the app itself for who can use the feature, how they reach it, which plans include it and the date it went live.
- Only describe what is live in production for customers. `shipped` is the production date. Leave out internal technical work, platform-admin features and anything about security vulnerabilities.
- Don't include confidential customer information. Don't name a customer or quote them word for word without their permission.
- Add a screenshot or short demo where it helps. Use made-up companies and people, never real customer data.
- Set `plan: Paid plans` when the feature needs one. The website doesn't publish plan names or prices. The build fails if the title is over 70 characters or the summary is over 160.

## Roadmap

The list is at the top of `src/pages/roadmap.astro`. Update it by hand when a major feature changes status.

- Only major features BureauFlow is committed to delivering, grouped by quarter: Planned, In development or Released. Aim for no more than six.
- Use In development only once work has started, and Released only once it is live for customers, under the quarter it went live.
- Leave out unapproved ideas, internal target dates, internal security work and confidential information.
- Nothing is published without the owner's approval.

## Blog posts

Add one Markdown file to `src/content/blog/` for each post. It appears at `/blog/<file name>` on its `published` day.

- Write for people who run or work in a UK payroll bureau. The post should be useful to someone who never buys BureauFlow. New features belong in What's new.
- Pick a question people search for, use it as the title or a heading, and answer it in the first paragraph.
- Check every payroll, tax or pensions fact against GOV.UK or The Pensions Regulator, link the source and say when it was checked.
- Set `published` to the day it goes live. A later date keeps the post off the website until then. `BLOG_SHOW_ALL=1 npm run dev` shows waiting posts on your own computer. This repository is public, so anyone can read a waiting post here.
- Waiting posts are published by `.github/workflows/publish-blog.yml` on Tuesday and Thursday mornings. It needs the repository secret `VERCEL_BLOG_DEPLOY_HOOK`, a Vercel deploy hook for `main`. To stop a post, change its date before its day.
- The build fails if the title is over 70 characters or the summary is over 160.
- The rules above on customer information and what is live apply here too.
