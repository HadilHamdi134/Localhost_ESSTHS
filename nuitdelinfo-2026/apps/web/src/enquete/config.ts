// Which exhibits have an enquête. Same list as ENQUETES on the server.
export const ENQUETE_IDS = ['regard-webb'] as const;

export const hasEnquete = (id: string): boolean =>
  (ENQUETE_IDS as readonly string[]).includes(id);

export const enquetePath = (id: string): string => `/expo/${id}/enquete`;
