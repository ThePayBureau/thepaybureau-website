import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { summary } from './check.mjs';
import { HUBSPOT_PORTAL_ID, REPO, VERCEL_CHECK } from './config.mjs';
import { parseEmail } from './email.mjs';
import { checkPack, readInputs } from './pack.mjs';
import { run } from './publish.mjs';
import { sendEmail } from './send.mjs';
import { Stop } from './stop.mjs';

const EMAIL = `---
subject: Hand over payrolls in one go
preview: Cover sickness without changing each payroll.
---
Hello,

You can **now** [hand over work](https://www.bureauflow.co.uk/updates/reassign-work) & more.

- One
- Two
`;

// ---- One pretend server for GitHub, HubSpot and Resend ----
let server;
let state;
const origin = () => `http://127.0.0.1:${server.address().port}`;

function reset() {
  state = {
    calls: [],
    pull: null,
    checkState: 'success',
    portalId: HUBSPOT_PORTAL_ID,
    people: [
      { id: '1', email: 'A@one.test' },
      { id: '2', email: 'b@two.test' },
      { id: '3', email: 'c@three.test', hs_email_optout: 'true' },
    ],
    segments: [{ id: 'live', name: 'Product updates' }, { id: 'prac', name: 'Practice' }],
    contacts: new Map(),
    broadcasts: [],
    sendStatus: 200,
  };
}
const addContact = (email, segments = [], unsubscribed = false) =>
  state.contacts.set(email, { id: `c-${email}`, email, segments: new Set(segments), unsubscribed });

function answer(method, path, query, body) {
  let m;
  if (path === `/repos/${REPO}/pulls/7`) return state.pull;
  if (/\/commits\/.+\/status$/.test(path)) return { statuses: [{ context: VERCEL_CHECK, state: state.checkState }] };
  if (path === '/account-info/v3/details') return { portalId: state.portalId };
  if (path === '/crm/v3/lists/21/memberships') {
    // Two pages, to prove both are read.
    const [first, ...rest] = state.people.map((p) => ({ recordId: p.id }));
    if (query.get('after')) return { results: rest };
    return { results: [first], paging: { next: { after: 'x' } } };
  }
  if (path === '/crm/v3/objects/contacts/batch/read') {
    return { results: body.inputs.map(({ id }) => state.people.find((p) => p.id === id)).filter((p) => p && !p.missing).map((p) => ({ id: p.id, properties: p })) };
  }
  if (path === '/segments') return { data: state.segments, has_more: false };
  if (path === '/broadcasts' && method === 'GET') return { data: state.broadcasts, has_more: false };
  if (path === '/broadcasts') {
    const b = { id: `b${state.broadcasts.length}`, status: 'draft', ...body };
    state.broadcasts.push(b);
    return { id: b.id };
  }
  if ((m = /^\/broadcasts\/([^/]+)(\/send)?$/.exec(path))) {
    const b = state.broadcasts.find((x) => x.id === m[1]);
    if (!m[2]) return b;
    if (state.sendStatus !== 200) return state.sendStatus;
    b.status = 'queued';
    return { id: b.id };
  }
  if ((m = /^\/segments\/([^/]+)\/contacts$/.exec(path))) {
    const all = [...state.contacts.values()].filter((c) => c.segments.has(m[1])).map(({ segments, ...c }) => c);
    const start = query.get('after') ? all.findIndex((c) => c.id === query.get('after')) + 1 : 0;
    return { data: all.slice(start, start + 1), has_more: start + 1 < all.length };
  }
  if (path === '/contacts') {
    addContact(body.email, body.segments.map((s) => s.id));
    return { id: `c-${body.email}` };
  }
  if ((m = /^\/contacts\/([^/]+)(?:\/segments\/(.+))?$/.exec(path))) {
    const key = decodeURIComponent(m[1]);
    const c = [...state.contacts.values()].find((x) => x.id === key || x.email === key);
    if (!c) return 404;
    if (method === 'POST') c.segments.add(m[2]);
    if (method === 'DELETE') c.segments.delete(m[2]);
    return { id: c.id, email: c.email, unsubscribed: c.unsubscribed };
  }
  return 500;
}

before(async () => {
  server = createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const url = new URL(req.url, 'http://x');
    const body = raw ? JSON.parse(raw) : undefined;
    state.calls.push({ method: req.method, path: url.pathname, body, auth: req.headers.authorization });
    const result = answer(req.method, url.pathname, url.searchParams, body);
    res.writeHead(typeof result === 'number' ? result : 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(typeof result === 'number' ? { message: 'secret a@one.test' } : result));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  Object.assign(process.env, {
    GITHUB_API_URL: origin(), HUBSPOT_API_URL: origin(), RESEND_API_URL: origin(), RESEND_PAUSE_MS: '0',
    HUBSPOT_TOKEN: 'hub', RESEND_API_KEY: 'res', PRACTICE_ADDRESS: 'Me@Owner.test',
  });
});
after(() => server.close());
beforeEach(reset);

const stops = (promise, pattern) => assert.rejects(promise, (e) => e instanceof Stop && pattern.test(e.message));
const pack = (maxRecipients = 5) => ({ maxRecipients, email: { ...parseEmail(EMAIL), name: 'pack-2027-01-22' } });
const send = (p = pack(), practice = false, progress = {}) => sendEmail(p, { practice, progress }).then(() => progress);
const sends = () => state.calls.filter((c) => c.path.endsWith('/send'));

// ---- The email itself ----
test('the email is rendered, escaped and always has an unsubscribe link', () => {
  const e = parseEmail(EMAIL.replace('One', '<script>x</script>'));
  assert.match(e.html, /<strong>now<\/strong> <a href="https:\/\/www\.bureauflow\.co\.uk\/updates\/reassign-work"/);
  assert.match(e.html, /&lt;script&gt;/);
  assert.match(e.html, /&amp; more/);
  for (const v of [e.html, e.text]) assert.match(v, /\{\{\{RESEND_UNSUBSCRIBE_URL\}\}\}[\s\S]*17378706/);
  assert.match(e.text, /hand over work \(https:/);
});
test('bad emails are refused', () => {
  const bad = {
    'outside BureauFlow': EMAIL.replace('www.bureauflow.co.uk', 'www.bureauflow.co.uk.evil.test'),
    'outside BureauFlow ': EMAIL.replace('https://www', 'http://www'),
    placeholders: EMAIL.replace('One', '{{{x}}}'),
    'unexpected line': EMAIL.replace('subject:', 'to:'),
    'must start with': 'Hello',
  };
  for (const [message, source] of Object.entries(bad)) assert.throws(() => parseEmail(source), new RegExp(message.trim()));
});

// ---- Who receives it ----
test('only eligible people are emailed, once', async () => {
  addContact('gone@old.test', ['live']);
  const progress = await send();
  const members = [...state.contacts.values()].filter((c) => c.segments.has('live')).map((c) => c.email).sort();
  assert.deepEqual(members, ['a@one.test', 'b@two.test']);
  assert.equal(sends().length, 1);
  assert.equal(state.broadcasts[0].segment_id, 'live');
  assert.match(progress.email, /2 people/);
  await stops(send(), /already has an email/);
  assert.equal(sends().length, 1);
});
test('an opt-out in Resend is never undone', async () => {
  addContact('a@one.test', [], true);
  const progress = await send();
  assert.equal(state.contacts.get('a@one.test').unsubscribed, true);
  assert.ok(!state.calls.some((c) => c.method === 'PATCH' || (c.body && 'unsubscribed' in c.body)));
  assert.match(progress.email, /1 person \(1 left out/);
});
test('nothing is sent when the list is wrong', async () => {
  await stops(send(pack(1)), /more than the 1 approved/);
  state.people[1].missing = true;
  await stops(send(), /every contact/);
  reset();
  state.portalId = 1;
  await stops(send(), /different account/);
  reset();
  state.people = Array.from({ length: 901 }, (_, i) => ({ id: String(i), email: `${i}@x.test` }));
  await stops(send(pack(999)), /limit of 900/);
  reset();
  state.segments.push({ id: 'dup', name: 'Product updates' });
  await stops(send(), /exactly one segment/);
  assert.equal(sends().length, 0);
});
test('an unclear send is reported, never repeated, and leaks nothing', async () => {
  state.sendStatus = 500;
  const progress = {};
  await assert.rejects(send(pack(), false, progress), (e) => !/test|secret/.test(e.message));
  assert.equal(sends().length, 1);
  assert.match(progress.email, /UNCLEAR/);
});
test('a practice run emails the practice address only and never reads HubSpot', async () => {
  await send(pack(), true);
  assert.deepEqual([...state.contacts.keys()], ['me@owner.test']);
  assert.equal(state.broadcasts[0].segment_id, 'prac');
  assert.equal(state.broadcasts[0].name, 'practice-pack-2027-01-22');
  assert.ok(!state.calls.some((c) => c.auth === 'Bearer hub'));
});

// ---- The exact version ----
const sh = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.test', ...args], { cwd, encoding: 'utf8' }).trim();
const NOW = new Date('2027-01-22T15:30:00Z');
let work;
let remote;
function commit(files) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(work, path)), { recursive: true });
    writeFileSync(join(work, path), content);
  }
  sh(work, 'add', '-A');
  sh(work, 'commit', '-qm', 'x');
  return sh(work, 'rev-parse', 'HEAD');
}
function repo(files) {
  remote = mkdtempSync(join(tmpdir(), 'remote-'));
  sh(remote, 'init', '-q', '--bare', '-b', 'main');
  work = mkdtempSync(join(tmpdir(), 'work-'));
  sh(work, 'init', '-q', '-b', 'main');
  sh(work, 'remote', 'add', 'origin', remote);
  const base = commit({ 'src/pages/roadmap.astro': 'old', 'marketing/emails/2027-01-15.md': EMAIL });
  sh(work, 'push', '-q', 'origin', 'main');
  sh(work, 'checkout', '-q', '-b', 'pack');
  const sha = commit(files);
  sh(work, 'push', '-q', 'origin', 'HEAD:refs/pull/7/head');
  process.chdir(work);
  state.pull = { state: 'open', head: { sha, repo: { full_name: REPO } }, base: { ref: 'main', sha: base } };
  return sha;
}
const check = (sha, extra = {}) => checkPack({ number: 7, sha, routine: true, maxRecipients: 5, ...extra }, NOW);
const GOOD = { 'src/content/updates/new.md': 'post', 'marketing/emails/2027-01-22.md': EMAIL };

test('a clean pack passes and shows the email being approved', async () => {
  const result = await check(repo(GOOD));
  assert.equal(result.email.name, 'pack-2027-01-22');
  assert.match(summary(result), /at most 5 people[\s\S]*Subject: Hand over payrolls/);
});
test('anything that changed after approval is refused', async () => {
  const sha = repo(GOOD);
  state.pull.head.sha = 'f'.repeat(40);
  await stops(check(sha), /has changed since/);
  state.pull.head.sha = sha;
  state.checkState = 'failure';
  await stops(check(sha), /build check/);
  state.checkState = 'success';
  sh(work, 'checkout', '-q', 'main');
  commit({ 'other.txt': 'x' });
  sh(work, 'push', '-q', 'origin', 'main');
  await stops(check(sha), /website has changed/);
});
test('a pack with anything unexpected in it is refused', async () => {
  for (const [file, pattern] of [
    ['.github/workflows/publish.yml', /can't change: \.github/],
    ['marketing/bin/config.mjs', /can't change/],
    ['src/pages/privacy.astro', /can't change/],
    ['marketing/emails/2027-01-15.md', /earlier email/],
    ['marketing/emails/2027-01-21.md', /one new email/],
  ]) await stops(check(repo({ ...GOOD, [file]: `${EMAIL}\nmore` })), pattern);
  await stops(check(repo({ 'marketing/emails/2027-01-10.md': EMAIL })), /too old/);
  await stops(check(repo(GOOD), { maxRecipients: 0 }), /most people/);
  await stops(check(repo({ 'src/content/updates/new.md': 'post' })), /must be 0/);
  await stops(check(repo(GOOD), { routine: false, maxRecipients: 0 }), /Only a weekly pack/);
});
test('starting again after publishing carries on with the same pack', async () => {
  const sha = repo(GOOD);
  sh(work, 'push', '-q', 'origin', `${sha}:main`);
  state.pull.state = 'closed';
  const result = await check(sha);
  assert.equal(result.published, true);
  assert.equal(result.email.name, 'pack-2027-01-22');
});
test('bad inputs are refused', () => {
  const good = { PR: '7', SHA: 'a'.repeat(40), KIND: 'weekly pack', MAX_RECIPIENTS: '5' };
  readInputs(good);
  for (const bad of [{ PR: '7;ls' }, { SHA: 'abc' }, { KIND: 'x' }, { MAX_RECIPIENTS: '-1' }]) assert.throws(() => readInputs({ ...good, ...bad }), Stop);
});

// ---- The switch ----
test('off touches nothing, practice skips the website, live publishes before emailing', async () => {
  const go = async (mode, overrides = {}) => {
    const done = [];
    await run(mode, {}, {}, {
      checkPack: async () => ({ ...pack(), sha: 'x', files: [] }),
      pushToMain: () => done.push('push'),
      waitUntilLive: async () => done.push('live'),
      sendEmail: async (_, { practice }) => done.push(practice ? 'practice' : 'email'),
      ...overrides,
    }).catch(() => done.push('stopped'));
    return done;
  };
  assert.deepEqual(await go('off'), []);
  assert.deepEqual(await go('practice'), ['practice']);
  assert.deepEqual(await go('live'), ['push', 'live', 'email']);
  assert.deepEqual(await go('live', { waitUntilLive: async () => { throw new Stop('x'); } }), ['push', 'stopped']);
});
