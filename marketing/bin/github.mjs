import { REPO, VERCEL_CHECK, VERCEL_PRODUCTION } from './config.mjs';
import { call } from './http.mjs';
import { Stop } from './stop.mjs';

const api = (path, options) =>
  call('GitHub', `${process.env.GITHUB_API_URL ?? 'https://api.github.com'}/repos/${REPO}${path}`, {
    token: process.env.GH_TOKEN,
    ...options,
  });
const read = (path) => api(path, { retry: true });

export const getPull = (number) => read(`/pulls/${number}`);

export async function assertPreviewPassed(sha) {
  const { statuses } = await read(`/commits/${sha}/status`);
  if (!statuses.some((s) => s.context === VERCEL_CHECK && s.state === 'success')) {
    throw new Stop("The website build check hasn't passed for this version.");
  }
}

/**
 * True once Vercel reports this commit live. More than one Vercel project can
 * build this repository under the same name, so every one of them must succeed.
 */
export async function isInProduction(sha) {
  const query = `sha=${sha}&environment=${encodeURIComponent(VERCEL_PRODUCTION)}`;
  const deployments = await read(`/deployments?${query}`);
  for (const { id } of deployments) {
    const [latest] = await read(`/deployments/${id}/statuses?per_page=1`);
    if (latest?.state !== 'success') return false;
  }
  return deployments.length > 0;
}

export const comment = (number, body) => api(`/issues/${number}/comments`, { method: 'POST', body: { body } });
