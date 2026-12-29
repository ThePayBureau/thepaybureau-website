// Turns marketing/emails/<date>.md into the HTML and plain-text email.
// Supports paragraphs, "## " headings, "- " bullets, **bold** and [links](…).
import { LINK_HOSTS } from './config.mjs';
import { Stop } from './stop.mjs';

const escape = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

function checkLink(href) {
  let url;
  try {
    url = new URL(href);
  } catch {
    throw new Stop(`The email has a link that isn't a full web address: ${href}`);
  }
  if (url.protocol !== 'https:' || url.username || url.port || !LINK_HOSTS.includes(url.hostname)) {
    throw new Stop(`The email links outside BureauFlow: ${href}`);
  }
}

const inlineHtml = (s) =>
  escape(s)
    .replace(LINK, (_, text, href) => `<a href="${href}" style="color:#5B34C4">${text}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

const inlineText = (s) => s.replace(LINK, '$1 ($2)').replace(/\*\*([^*]+)\*\*/g, '$1');

export function parseEmail(source) {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]+)$/.exec(source.replace(/\r\n/g, '\n'));
  if (!match) throw new Stop('The email file must start with its subject and preview between --- lines.');
  const fields = {};
  for (const line of match[1].split('\n')) {
    const field = /^(subject|preview): (.+)$/.exec(line);
    if (!field || fields[field[1]]) throw new Stop(`The email file has an unexpected line: ${line}`);
    fields[field[1]] = field[2].trim();
  }
  const { subject, preview } = fields;
  if (!subject || subject.length > 100) throw new Stop('The email subject must be 1 to 100 characters.');
  if (!preview || preview.length > 160) throw new Stop('The email preview must be 1 to 160 characters.');
  // Resend fills in {{{…}}} itself, so an approved email must never contain any.
  if (source.includes('{{')) throw new Stop('The email must not contain {{ placeholders.');

  const body = match[2].trim();
  const links = [...body.matchAll(LINK)].map((m) => m[2]);
  links.forEach(checkLink);

  const html = [];
  const text = [];
  for (const block of body.split(/\n\s*\n/)) {
    const lines = block.split('\n').map((l) => l.trim());
    if (lines[0].startsWith('## ') && lines.length === 1) {
      html.push(`<h2 style="font-size:18px;margin:28px 0 8px">${inlineHtml(lines[0].slice(3))}</h2>`);
      text.push(inlineText(lines[0].slice(3)));
    } else if (lines.every((l) => l.startsWith('- '))) {
      const items = lines.map((l) => l.slice(2));
      html.push(`<ul style="margin:0 0 16px;padding-left:20px">${items.map((i) => `<li>${inlineHtml(i)}</li>`).join('')}</ul>`);
      text.push(items.map((i) => `- ${inlineText(i)}`).join('\n'));
    } else {
      html.push(`<p style="margin:0 0 16px">${inlineHtml(lines.join(' '))}</p>`);
      text.push(inlineText(lines.join(' ')));
    }
  }
  return { subject, preview, links: [...new Set(links)], html: page(html.join('\n')), text: plain(text.join('\n\n')) };
}

const WHY = 'You are receiving this because your business is on the BureauFlow product update list.';
const COMPANY =
  'BureauFlow Limited, registered in England and Wales, company number 17378706. Registered office: 66 Paul Street, London EC2A 4NA, United Kingdom.';

const page = (body) => `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#F7F5FB">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;background:#FFFFFF;color:#2B2140;font:16px/1.6 Arial,sans-serif">
<p style="font-size:20px;font-weight:bold;color:#5B34C4;margin:0 0 24px">BureauFlow</p>
${body}
<p style="border-top:1px solid #D9CEEC;margin:32px 0 0;padding-top:16px;font-size:13px;color:#43365C">${WHY} <a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:#5B34C4">Unsubscribe</a>.</p>
<p style="margin:8px 0 0;font-size:13px;color:#43365C">${COMPANY}</p>
</div></body></html>`;

const plain = (body) => `${body}\n\n--\n${WHY}\nUnsubscribe: {{{RESEND_UNSUBSCRIBE_URL}}}\n\n${COMPANY}\n`;
