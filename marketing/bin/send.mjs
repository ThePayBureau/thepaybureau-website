// Emails the approved pack once: HubSpot says who may receive it, Resend sends.
import { FROM, HARD_LIMIT, HUBSPOT_LIST_ID, HUBSPOT_PORTAL_ID, PRACTICE_SEGMENT, REPLY_TO, SEGMENT } from './config.mjs';
import { call } from './http.mjs';
import { Stop } from './stop.mjs';

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const clean = (email) => email.trim().toLowerCase();

function need(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Stop(`The key ${name} is missing.`);
  return value;
}

const hubspot = (path, options) =>
  call('HubSpot', `${process.env.HUBSPOT_API_URL ?? 'https://api.hubapi.com'}${path}`, {
    token: need('HUBSPOT_TOKEN'),
    retry: true, // every HubSpot call here only reads
    ...options,
  });

async function resend(path, options) {
  await pause(Number(process.env.RESEND_PAUSE_MS ?? 600)); // stay under the rate limit
  return call('Resend', `${process.env.RESEND_API_URL ?? 'https://api.resend.com'}${path}`, {
    token: need('RESEND_API_KEY'),
    ...options,
  });
}

async function resendList(path) {
  const items = [];
  let after = '';
  for (;;) {
    const page = await resend(`${path}?limit=100${after}`, { retry: true });
    if (!Array.isArray(page?.data)) throw new Stop('Resend sent a list that could not be read.');
    items.push(...page.data);
    if (!page.has_more) return items;
    if (!page.data.length) throw new Stop('Resend sent an incomplete list.');
    after = `&after=${encodeURIComponent(page.data.at(-1).id)}`;
  }
}

/** Addresses on the cleared list now, without anyone who has opted out. */
export async function eligibleAddresses() {
  const { portalId } = await hubspot('/account-info/v3/details');
  if (portalId !== HUBSPOT_PORTAL_ID) throw new Stop('The HubSpot key belongs to a different account.');

  const ids = [];
  let after = '';
  do {
    const page = await hubspot(`/crm/v3/lists/${HUBSPOT_LIST_ID}/memberships?limit=100${after}`);
    if (!Array.isArray(page?.results)) throw new Stop('HubSpot sent a list that could not be read.');
    ids.push(...page.results.map((r) => String(r.recordId)));
    const next = page.paging?.next?.after;
    after = next ? `&after=${encodeURIComponent(next)}` : '';
  } while (after);
  if (ids.length > HARD_LIMIT) throw new Stop(`The list has ${ids.length} people, over the limit of ${HARD_LIMIT}.`);

  const addresses = new Set();
  for (let i = 0; i < ids.length; i += 100) {
    const inputs = ids.slice(i, i + 100).map((id) => ({ id }));
    const { results } = await hubspot('/crm/v3/objects/contacts/batch/read', {
      method: 'POST',
      body: { inputs, properties: ['email', 'hs_email_optout', 'hs_email_bad_address'] },
    });
    if (results?.length !== inputs.length) throw new Stop("HubSpot didn't return every contact on the list.");
    for (const { properties: p } of results) {
      if (p.email && p.hs_email_optout !== 'true' && p.hs_email_bad_address !== 'true') addresses.add(clean(p.email));
    }
  }
  return addresses;
}

async function findSegment(name) {
  const found = (await resendList('/segments')).filter((s) => s.name === name);
  if (found.length !== 1) throw new Stop(`Resend needs exactly one segment called "${name}".`);
  return found[0].id;
}

/**
 * Makes the segment hold exactly these addresses. It never changes anyone's
 * unsubscribed setting, so an opt-out in Resend always stands.
 */
async function syncSegment(id, wanted) {
  const path = `/segments/${id}/contacts`;
  const current = new Map((await resendList(path)).map((c) => [clean(c.email), c]));
  for (const [email, contact] of current) {
    if (!wanted.has(email)) await resend(`/contacts/${encodeURIComponent(contact.id)}/segments/${id}`, { method: 'DELETE', retry: true, allow404: true });
  }
  for (const email of wanted) {
    if (current.has(email)) continue;
    const existing = await resend(`/contacts/${encodeURIComponent(email)}`, { retry: true, allow404: true });
    if (existing) await resend(`/contacts/${encodeURIComponent(existing.id)}/segments/${id}`, { method: 'POST', retry: true });
    else await resend('/contacts', { method: 'POST', body: { email, segments: [{ id }] } });
  }
  return resendList(path);
}

/** Returns a sentence saying what happened. `progress.email` tracks it for the failure notice. */
export async function sendEmail({ email, maxRecipients }, { practice, progress }) {
  const name = practice ? `practice-${email.name}` : email.name;
  if ((await resendList('/broadcasts')).some((b) => b.name === name)) {
    throw new Stop(`Resend already has an email called ${name}, so nothing more was sent. Look at it in Resend.`);
  }

  const wanted = practice ? new Set([clean(need('PRACTICE_ADDRESS'))]) : await eligibleAddresses();
  const segment = await findSegment(practice ? PRACTICE_SEGMENT : SEGMENT);
  const limit = practice ? 1 : maxRecipients;
  if (!wanted.size) throw new Stop('Nobody is eligible to receive this email.');
  if (wanted.size > limit) throw new Stop(`The list now has ${wanted.size} people, more than the ${limit} approved.`);

  const members = await syncSegment(segment, wanted);
  const listed = new Set(members.map((c) => clean(c.email)));
  if (members.length !== wanted.size || [...wanted].some((e) => !listed.has(e))) {
    throw new Stop("Resend's list doesn't match HubSpot's yet, so nothing was sent.");
  }
  const people = members.filter((c) => c.unsubscribed === false).length;
  if (!people) throw new Stop('Everyone on the list has unsubscribed.');

  const { id } = await resend('/broadcasts', {
    method: 'POST',
    body: { name, segment_id: segment, from: FROM, reply_to: [REPLY_TO], subject: email.subject, preview_text: email.preview, html: email.html, text: email.text },
  });
  const draft = await resend(`/broadcasts/${encodeURIComponent(id)}`, { retry: true });
  if (draft.status !== 'draft' || draft.segment_id !== segment || draft.subject !== email.subject) {
    throw new Stop("Resend's draft doesn't match the approved email, so it was not sent.");
  }

  progress.email = 'UNCLEAR: check Resend before doing anything else';
  await resend(`/broadcasts/${encodeURIComponent(id)}/send`, { method: 'POST', body: {} });
  const optedOut = members.length - people;
  progress.email = `handed to Resend for ${people} ${people === 1 ? 'person' : 'people'}${optedOut ? ` (${optedOut} left out because they unsubscribed in Resend; mark them in HubSpot too)` : ''}`;
}
