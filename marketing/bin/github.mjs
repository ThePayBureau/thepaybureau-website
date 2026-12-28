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

/** True once Vercel reports a successful production deployment of this commit. */
export async function isInProduction(sha) {
  const query = `sha=${sha}&environment=${encodeURIComponent(VERCEL_PRODUCTION)}`;
  for (const { id } of await read(`/deployments?${query}`)) {
    const [latest] = await read(`/deployments/${id}/statuses?per_page=1`);
    if (latest?.state === 'success') return true;
  }
  return false;
}

export const comment = (number, body) => api(`/issues/${number}/comments`, { method: 'POST', body: { body } });
