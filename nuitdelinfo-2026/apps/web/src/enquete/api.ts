// Fetch helpers of the enquête, with a 10 s timeout.
import type { DecisionChoice, Enquete, EnqueteDecision, ScenarioId } from '@app/shared';

export const TIMEOUT_MS = 10_000;

/** The server could not be reached (offline, timeout). */
export class NetworkError extends Error {
  constructor() {
    super('network');
    this.name = 'NetworkError';
  }
}

/** The server answered with an error status. `message` is the server's own. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request(path: string, init: RequestInit = {}): Promise<unknown> {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), TIMEOUT_MS);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout.signal]) : timeout.signal;
  let response: Response;
  try {
    response = await fetch(path, { ...init, signal });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new NetworkError();
  } finally {
    clearTimeout(timer);
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
        ? body.error
        : '';
    throw new ApiError(response.status, message);
  }
  return body;
}

export async function fetchEnquete(id: string, signal?: AbortSignal): Promise<Enquete> {
  return (await request(`/api/enquete/${encodeURIComponent(id)}`, { signal })) as Enquete;
}

export async function fetchDecisions(id: string, signal?: AbortSignal): Promise<EnqueteDecision[]> {
  return (await request(`/api/enquete/${encodeURIComponent(id)}/decisions`, { signal })) as EnqueteDecision[];
}

export interface DecisionInput {
  scenario: ScenarioId;
  choice: DecisionChoice;
  reason: string;
}

export async function postDecision(id: string, input: DecisionInput): Promise<EnqueteDecision> {
  return (await request(`/api/enquete/${encodeURIComponent(id)}/decision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })) as EnqueteDecision;
}
