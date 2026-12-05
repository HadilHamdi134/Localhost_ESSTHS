// Data Detective: the journal of decisions, in memory (lost on redeploy).
import { randomUUID } from 'node:crypto';
import type { EnqueteDecision } from '@app/shared';

export type NewDecision = Omit<EnqueteDecision, 'id' | 'at'>;

export interface DecisionStore {
  add(decision: NewDecision): EnqueteDecision;
  /** Newest first. */
  list(exhibitId: string, limit: number): EnqueteDecision[];
  reset(): void;
}

export interface StoreOptions {
  /** At most this many entries; the oldest is dropped when full. */
  capacity?: number;
  /** Injected so tests pass fixed values. */
  now?: () => Date;
  newId?: () => string;
}

export const STORE_CAPACITY = 500;

export class MemoryDecisionStore implements DecisionStore {
  private entries: EnqueteDecision[] = [];
  private readonly capacity: number;
  private readonly now: () => Date;
  private readonly newId: () => string;

  constructor(options: StoreOptions = {}) {
    this.capacity = options.capacity ?? STORE_CAPACITY;
    this.now = options.now ?? (() => new Date());
    this.newId = options.newId ?? randomUUID;
  }

  add(decision: NewDecision): EnqueteDecision {
    const entry: EnqueteDecision = {
      ...decision,
      id: this.newId(),
      at: this.now().toISOString(),
    };
    this.entries.push(entry);
    while (this.entries.length > this.capacity) this.entries.shift();
    return structuredClone(entry);
  }

  list(exhibitId: string, limit: number): EnqueteDecision[] {
    return structuredClone(
      this.entries.filter((e) => e.exhibitId === exhibitId).reverse().slice(0, limit),
    );
  }

  reset(): void {
    this.entries = [];
  }
}
