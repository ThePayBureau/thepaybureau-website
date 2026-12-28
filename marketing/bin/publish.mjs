// Runs only after approval. MARKETING_MODE decides how far it goes:
//   off       check again, then stop (also when the setting is missing)
//   practice  don't touch the website; email the practice address only
//   live      publish the approved version, check it is live, then email
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { REPO, SITE } from './config.mjs';
import { comment, isInProduction } from './github.mjs';
import { checkPack, git, readInputs } from './pack.mjs';
import { sendEmail } from './send.mjs';
import { Stop, reason } from './stop.mjs';

const pause = (s) => new Promise((r) => setTimeout(r, s * 1000));
const GITHUB_HOST_KEY = 'github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl\n';

/** Moves main to exactly the approved commit. Git refuses if main has moved on. */
function pushToMain(sha) {
  const key = process.env.PUBLISH_DEPLOY_KEY?.trim();
  if (!key) throw new Stop('The key PUBLISH_DEPLOY_KEY is missing.');
  const dir = mkdtempSync(join(tmpdir(), 'publish-'));
  try {
    writeFileSync(join(dir, 'key'), `${key}\n`);
    chmodSync(join(dir, 'key'), 0o600);
    writeFileSync(join(dir, 'known_hosts'), GITHUB_HOST_KEY);
    const ssh = `ssh -i ${dir}/key -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=${dir}/known_hosts`;
    git('-c', `core.sshCommand=${ssh}`, 'push', '--quiet', `git@github.com:${REPO}.git`, `${sha}:refs/heads/main`);
  } catch {
    throw new Stop('GitHub refused to update the website.');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function waitUntilLive({ sha, files, email }) {
  const deadline = Date.now() + 10 * 60_000;
  while (!(await isInProduction(sha))) {
    if (Date.now() > deadline) throw new Stop("The website hasn't reported this version live after 10 minutes.");
    await pause(15);
  }
  const posts = files.map((f) => /^src\/content\/updates\/(.+)\.md$/.exec(f.path)?.[1]).filter(Boolean);
  const pages = new Set([...posts.map((slug) => `${SITE}/updates/${slug}`), ...(email?.links ?? []).filter((l) => l.startsWith(SITE))]);
  for (const url of pages) {
    for (let attempt = 1; ; attempt++) {
      const ok = await fetch(url, { signal: AbortSignal.timeout(20_000) }).then((r) => r.ok, () => false);
      if (ok) break;
      if (attempt === 5) throw new Stop(`This page isn't working on the live website: ${url}`);
      await pause(10);
    }
  }
}

export async function run(mode, inputs, progress, steps = { checkPack, pushToMain, waitUntilLive, sendEmail }) {
  const pack = await steps.checkPack(inputs);
  if (pack.published) progress.website = 'already published';
  if (mode === 'off') return;
  if (mode === 'practice') {
    if (!pack.email) throw new Stop('A practice run needs an email in the pack.');
    return steps.sendEmail(pack, { practice: true, progress });
  }
  if (!pack.published) {
    steps.pushToMain(pack.sha);
    progress.website = 'updated, not yet confirmed live';
  }
  await steps.waitUntilLive(pack);
  progress.website = 'published and confirmed live';
  if (pack.email) await steps.sendEmail(pack, { practice: false, progress });
}

if (import.meta.main) {
  const progress = { website: 'not changed', email: 'not sent' };
  const mode = process.env.MARKETING_MODE?.trim() || 'off';
  let failure;
  try {
    if (!['off', 'practice', 'live'].includes(mode)) throw new Stop('MARKETING_MODE must be off, practice or live.');
    await run(mode, readInputs(), progress);
  } catch (error) {
    failure = reason(error);
    process.exitCode = 1;
  }
  const report = [
    failure ? `**Stopped: ${failure}**` : `**Finished${mode === 'live' ? '' : ` (${mode === 'off' ? 'switched off, so nothing was published or sent' : 'practice run'})`}.**`,
    `- Website: ${progress.website}`,
    `- Email: ${progress.email}`,
  ].join('\n');
  console.log(report);
  // The mention makes GitHub email the operator. If it fails, the red run remains.
  await comment(process.env.PR, `@MMSoftwareDev ${report}`).catch(() => console.error("Couldn't add the result to the pull request."));
}
