// Runs before approval, with no keys. Writes what is being approved to the run
// page, which is where the Approve button is.
import { appendFileSync } from 'node:fs';
import { REPO } from './config.mjs';
import { checkPack, readInputs } from './pack.mjs';
import { reason } from './stop.mjs';

const fence = (s) => `~~~~text\n${s.replace(/~~~~/g, '~ ~ ~ ~')}\n~~~~`;

export function summary(pack) {
  const lines = [
    pack.routine ? '# Weekly pack: read this, then approve' : '# NOT a weekly pack: another website change',
    '',
    `Version [${pack.sha.slice(0, 7)}](https://github.com/${REPO}/commit/${pack.sha}) of [pull request ${pack.number}](https://github.com/${REPO}/pull/${pack.number}/files). Approving covers this exact version only.`,
    '',
    `## Website: ${pack.files.length} ${pack.files.length === 1 ? 'file' : 'files'}`,
    fence(pack.files.map((f) => `${{ A: 'New', M: 'Changed', D: 'DELETED' }[f.status] ?? f.status}: ${f.path}`).join('\n')),
  ];
  if (pack.files.some((f) => /^(\.github|marketing\/bin)\//.test(f.path))) {
    lines.push('**This changes the publishing controls themselves. Get an independent review before approving.**');
  }
  if (pack.email) {
    lines.push(
      `## Email: at most ${pack.maxRecipients} people`,
      fence(`Subject: ${pack.email.subject}\nPreview: ${pack.email.preview}\n\n${pack.email.text}`),
    );
  } else {
    lines.push('## Email: none');
  }
  return lines.join('\n');
}

if (import.meta.main) {
  try {
    // Not printed to the log as well: GitHub treats log lines starting "::" as commands.
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary(await checkPack(readInputs()))}\n`);
  } catch (error) {
    console.error(`Stopped: ${reason(error)}`);
    process.exitCode = 1;
  }
}
