import { Stop } from './stop.mjs';

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * One JSON request. Errors name the service and status only, never the address
 * (it can hold an email address) or the reply. `retry` is for calls that are
 * safe to repeat; creating and sending a broadcast never use it.
 */
export async function call(service, url, { method = 'GET', token, body, retry = false, allow404 = false } = {}) {
  for (let attempt = 1; ; attempt++) {
    let response;
    try {
      response = await fetch(url, {
        method,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'bureauflow-website',
          ...(token && { Authorization: `Bearer ${token}` }),
          ...(body && { 'Content-Type': 'application/json' }),
        },
        body: body && JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      if (retry && attempt < 4) {
        await pause(1000 * attempt);
        continue;
      }
      throw new Stop(`${service} didn't answer.`);
    }
    if (response.ok) return response.status === 204 ? null : response.json();
    if (allow404 && response.status === 404) return null;
    if (retry && attempt < 4 && (response.status === 429 || response.status >= 500)) {
      await pause(1000 * attempt);
      continue;
    }
    throw new Stop(`${service} refused a request (${response.status}).`);
  }
}
