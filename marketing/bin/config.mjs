// Settings for the weekly marketing pack. Nothing here is secret: keys live in
// the protected "publish" environment and are only released after approval.
export const REPO = 'ThePayBureau/thepaybureau-website';
export const SITE = 'https://www.bureauflow.co.uk';
export const LINK_HOSTS = ['www.bureauflow.co.uk', 'app.bureauflow.co.uk'];

export const HUBSPOT_PORTAL_ID = 149558005;
export const HUBSPOT_LIST_ID = '21'; // "the cleared contacts list"

export const FROM = 'BureauFlow <hello@updates.bureauflow.co.uk>';
export const REPLY_TO = 'support@bureauflow.co.uk';
export const SEGMENT = 'Product updates';
export const PRACTICE_SEGMENT = 'Practice';
/** Resend's free plan stops at 1,000 contacts, so stop well before it. */
export const HARD_LIMIT = 900;

/** An approval request older than this can no longer be used. */
export const MAX_AGE_DAYS = 6;

export const VERCEL_CHECK = 'Vercel – thepaybureau-website';
export const VERCEL_PRODUCTION = 'Production – thepaybureau-website';

/** The only files a weekly pack may add or change. */
export const PACK_FILES = [
  /^src\/content\/updates\/[a-z0-9-]+\.md$/,
  /^src\/pages\/(roadmap|faq|help)\.astro$/,
  /^public\/assets\/img\/updates\/[a-z0-9-]+\.(png|jpg|webp)$/,
  /^marketing\/emails\/\d{4}-\d{2}-\d{2}\.md$/,
];
