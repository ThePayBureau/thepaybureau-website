// Works out exactly what one approved version contains, and refuses anything
// that doesn't match. Runs before approval, and again after it.
import { execFileSync } from 'node:child_process';
import { MAX_AGE_DAYS, PACK_FILES, REPO } from './config.mjs';
import { parseEmail } from './email.mjs';
import { assertPreviewPassed, getPull } from './github.mjs';
import { Stop } from './stop.mjs';

export const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

const isAncestor = (a, b) => {
  try {
    git('merge-base', '--is-ancestor', a, b);
    return true;
  } catch {
    return false;
  }
};

export function readInputs(env = process.env) {
  const { PR, SHA, KIND, MAX_RECIPIENTS } = env;
  if (!/^[1-9]\d{0,5}$/.test(PR ?? '')) throw new Stop('The pull request number is not valid.');
  if (!/^[0-9a-f]{40}$/.test(SHA ?? '')) throw new Stop('The version must be a full 40-character commit reference.');
  if (!['weekly pack', 'other website change'].includes(KIND)) throw new Stop('The kind of change is not valid.');
  if (!/^\d{1,3}$/.test(MAX_RECIPIENTS ?? '')) throw new Stop('The most people to email must be a number from 0 to 999.');
  return { number: Number(PR), sha: SHA, routine: KIND === 'weekly pack', maxRecipients: Number(MAX_RECIPIENTS) };
}

export async function checkPack({ number, sha, routine, maxRecipients }, now = new Date()) {
  git('fetch', '--quiet', 'origin', '+refs/heads/main:refs/remotes/origin/main', `+refs/pull/${number}/head:refs/remotes/pull/head`);

  const pull = await getPull(number);
  if (pull.head.sha !== sha) throw new Stop('The pull request has changed since this version was prepared. Prepare and approve it again.');
  if (pull.base.ref !== 'main') throw new Stop("The pull request isn't for the main branch.");
  if (pull.head.repo?.full_name !== REPO) throw new Stop('The pull request comes from another repository.');

  // Already on main means an earlier attempt published it and stopped later.
  const published = isAncestor(sha, 'origin/main');
  if (!published) {
    if (pull.state !== 'open') throw new Stop('The pull request is closed.');
    if (!isAncestor('origin/main', sha)) throw new Stop('The website has changed since this version was prepared. Update it and approve it again.');
  }
  await assertPreviewPassed(sha);

  const base = git('merge-base', published ? pull.base.sha : 'origin/main', sha);
  // :<old mode> <new mode> <old> <new> <status>\0<path>\0
  const raw = git('diff', '--raw', '-z', '--no-renames', base, sha).split('\0').filter(Boolean);
  const files = [];
  for (let i = 0; i < raw.length; i += 2) {
    const [, mode, , , status] = raw[i].split(' ');
    files.push({ path: raw[i + 1], mode, status });
  }
  if (!files.length) throw new Stop('This version changes nothing.');

  const emails = files.filter((f) => f.path.startsWith('marketing/emails/'));
  if (!routine) {
    if (emails.length || maxRecipients) throw new Stop('Only a weekly pack can send an email.');
    return { number, sha, published, files, routine };
  }

  const unexpected = files.filter((f) => !PACK_FILES.some((p) => p.test(f.path)) || f.mode !== '100644' || !['A', 'M'].includes(f.status));
  if (unexpected.length) throw new Stop(`A weekly pack can't change: ${unexpected.map((f) => f.path).join(', ')}`);

  if (!emails.length) {
    if (maxRecipients) throw new Stop('There is no email in this pack, so the most people to email must be 0.');
    return { number, sha, published, files, routine };
  }
  if (emails.length > 1 || emails[0].status !== 'A') throw new Stop('A pack can hold one new email, and an earlier email can never be changed.');
  if (!maxRecipients) throw new Stop('Say the most people this email may go to.');

  const date = emails[0].path.slice('marketing/emails/'.length, -'.md'.length);
  const age = (Date.parse(now.toISOString().slice(0, 10)) - Date.parse(date)) / 86_400_000;
  if (!(age >= 0 && age <= MAX_AGE_DAYS)) throw new Stop(`This email is dated ${date}, so it is too old or too early to send.`);

  const email = parseEmail(git('show', `${sha}:${emails[0].path}`));
  return { number, sha, published, files, routine, maxRecipients, email: { ...email, name: `pack-${date}` } };
}
