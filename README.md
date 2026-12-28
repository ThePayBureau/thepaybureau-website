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

- `src/pages/`: 12 standalone pages plus the 404, and the "What's new" list and post pages in `src/pages/updates/`. There is no shared layout, so header, footer and meta tag changes must be made on every page.
- `src/content/updates/`: "What's new" posts, one Markdown file per release.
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
- Set `plan: Paid plans` when the feature needs one. The website doesn't publish plan names or prices. The build fails if the title is over 70 characters or the summary is over 160.
