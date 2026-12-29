/**
 * A deliberate stop with a plain-English reason. This repository is public, so
 * only these messages are ever printed: never a contact, a key or a reply body.
 */
export class Stop extends Error {}

export const reason = (error) =>
  error instanceof Stop ? error.message : `Unexpected ${error?.name ?? 'error'}. Details are withheld because these logs are public.`;
