// Standardized Idempotency Engine for UniERP Core Domain Operations
// Prevents duplicate execution of mission-critical transactions, notification cascades, and audit logs.

export class IdempotencyRegistry {
  private cache: Map<string, {
    status: "processing" | "completed" | "failed";
    payload: any;
    timestamp: number;
    expiresAt: number;
  }> = new Map();

  private readonly defaultTtlMs = 24 * 60 * 60 * 1000; // 24 hours
  private blocksCount = 0;

  constructor() {
    // Periodic garbage collector
    if (typeof setInterval !== "undefined") {
      setInterval(() => this.cleanup(), 5 * 60 * 1000).unref();
    }
  }

  /**
   * Generates a deterministic idempotency key for domain workflows
   */
  public generateKey(prefix: string, identifiers: (string | number)[]): string {
    const sanitizedSecs = identifiers.map(id => String(id).replace(/[^a-zA-Z0-9_-]/g, ""));
    return `${prefix}:${sanitizedSecs.join(":")}`;
  }

  /**
   * Checks if an operation has been executed or is currently processing
   */
  public check(key: string): { status: "processing" | "completed" | "failed"; payload: any } | null {
    const record = this.cache.get(key);
    if (!record) return null;

    if (Date.now() > record.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return {
      status: record.status,
      payload: record.payload
    };
  }

  /**
   * Registers a new execution or updates an existing processing status
   */
  public register(key: string, status: "processing" | "completed" | "failed", payload: any = null, ttlMs = this.defaultTtlMs): void {
    this.cache.set(key, {
      status,
      payload,
      timestamp: Date.now(),
      expiresAt: Date.now() + ttlMs
    });
  }

  /**
   * Releases or deletes an active execution key (e.g. if an operation failed and needs retries)
   */
  public release(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Record a blocked duplicate execution metric
   */
  public incrementBlocks(): void {
    this.blocksCount++;
  }

  /**
   * Retrieve total deduplication count
   */
  public getBlocksCount(): number {
    return this.blocksCount;
  }

  /**
   * Wipe stale keys out of caching registers
   */
  private cleanup(): void {
    const now = Date.now();
    for (const [key, record] of this.cache.entries()) {
      if (now > record.expiresAt) {
        this.cache.delete(key);
      }
    }
  }

  public getCacheSize(): number {
    return this.cache.size;
  }

  /**
   * Wipes all entries for test reset scenarios
   */
  public clear(): void {
    this.cache.clear();
    this.blocksCount = 0;
  }
}

export const idempotency = new IdempotencyRegistry();
