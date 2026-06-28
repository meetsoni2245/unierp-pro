// Centralized Event Bus for UniERP Pub/Sub Architecture
// Decouples core modules (Admissions, Onboarding, Attendance, Promotion, Finance, Notifications, Auditing)

import { AsyncLocalStorage } from "async_hooks";
import { db } from "../db/index.ts";
import { auditLogs } from "../db/schema.ts";
import { idempotency } from "./idempotency.ts";

export enum DomainEvents {
  STUDENT_APPROVED = "STUDENT_APPROVED",
  STUDENT_CREATED = "STUDENT_CREATED",
  STUDENT_ONBOARDED = "STUDENT_ONBOARDED",
  PASSWORD_CHANGED = "PASSWORD_CHANGED",
  ATTENDANCE_MARKED = "ATTENDANCE_MARKED",
  ATTENDANCE_UPDATED = "ATTENDANCE_UPDATED",
  PROMOTION_COMPLETED = "PROMOTION_COMPLETED",
  FEE_GENERATED = "FEE_GENERATED",
  FEE_PAID = "FEE_PAID",
  RESULT_PUBLISHED = "RESULT_PUBLISHED",
  SESSION_ACTIVATED = "SESSION_ACTIVATED",
  TIMETABLE_UPDATED = "TIMETABLE_UPDATED",
  COURSE_ENROLLED = "COURSE_ENROLLED",
  COURSE_UNENROLLED = "COURSE_UNENROLLED",
  NOTIFICATION_CREATED = "NOTIFICATION_CREATED",
  RESULT_GENERATED = "RESULT_GENERATED",
  RESULT_REVISED = "RESULT_REVISED",
  SGPA_CALCULATED = "SGPA_CALCULATED",
  CGPA_CALCULATED = "CGPA_CALCULATED",
  TRANSCRIPT_UPDATED = "TRANSCRIPT_UPDATED",
  GRADUATION_ELIGIBILITY_UPDATED = "GRADUATION_ELIGIBILITY_UPDATED",
  TRANSCRIPT_GENERATED = "TRANSCRIPT_GENERATED",
  TRANSCRIPT_ARCHIVED = "TRANSCRIPT_ARCHIVED",
  GRADUATION_EVALUATED = "GRADUATION_EVALUATED",
  GRADUATION_ELIGIBLE = "GRADUATION_ELIGIBLE",
  GRADUATION_ON_HOLD = "GRADUATION_ON_HOLD",
  GRADUATION_APPROVED = "GRADUATION_APPROVED",
  GRADUATION_REVOKED = "GRADUATION_REVOKED",
  GUARDIAN_LINKED = "GUARDIAN_LINKED",
  GUARDIAN_UNLINKED = "GUARDIAN_UNLINKED",
  PARENT_ACCOUNT_CREATED = "PARENT_ACCOUNT_CREATED",
  PARENT_NOTIFICATION_CREATED = "PARENT_NOTIFICATION_CREATED",
  FINANCIAL_HOLD_APPLIED = "FINANCIAL_HOLD_APPLIED",
  DEGREE_VERIFICATION_CREATED = "DEGREE_VERIFICATION_CREATED",
  DEGREE_VERIFICATION_REVOKED = "DEGREE_VERIFICATION_REVOKED",
  TRANSCRIPT_VERIFICATION_CREATED = "TRANSCRIPT_VERIFICATION_CREATED",
  TRANSCRIPT_VERIFICATION_REVOKED = "TRANSCRIPT_VERIFICATION_REVOKED",
  PUBLIC_VERIFICATION_PERFORMED = "PUBLIC_VERIFICATION_PERFORMED",
  CAMPUS_CREATED = "CAMPUS_CREATED",
  CAMPUS_UPDATED = "CAMPUS_UPDATED",
  CAMPUS_ARCHIVED = "CAMPUS_ARCHIVED",
  STUDENT_TRANSFERRED = "STUDENT_TRANSFERRED",
  FACULTY_TRANSFERRED = "FACULTY_TRANSFERRED",
  CAMPUS_SETTINGS_UPDATED = "CAMPUS_SETTINGS_UPDATED"
}

export type EventHandler<T = any> = (payload: T) => void | Promise<void>;

export interface TraceContext {
  traceId: string;
  depth: number;
  eventsChain: string[];
}

export const eventLocalStorage = new AsyncLocalStorage<TraceContext>();

export interface MonitoredEvent {
  id: string;
  eventName: string;
  timestamp: string;
  subscriberCount: number;
  payload: any;
  status: "success" | "failed" | "loop_prevented";
  errors: string[];
  successCount: number;
  failureCount: number;
  failures: string[];
  traceId: string;
  depth: number;
  eventsChain: string[];
  averageRuntime?: number;
}

class EventBus {
  private subscribers: Map<string, Set<EventHandler>> = new Map();
  private history: MonitoredEvent[] = [];
  private readonly maxHistory = 100;

  // Operational metrics
  private totalEventsPublished = 0;
  private totalSubscribersExecuted = 0;
  private totalFailuresCount = 0;
  private loopDetectionCount = 0;
  private totalSubscriberRuntimeSumMs = 0;
  private totalSubscriberRuntimeCount = 0;

  constructor() {
    console.log("[EventBus] Initialized in-process core system with loop and fraud protection.");
  }

  /**
   * Subscribe a handler to a specific event
   */
  public subscribe<T = any>(eventName: string | DomainEvents, handler: EventHandler<T>): void {
    const key = String(eventName);
    if (!this.subscribers.has(key)) {
      this.subscribers.set(key, new Set());
    }
    this.subscribers.get(key)!.add(handler);
    console.log(`[EventBus] Subscriber registered for event: ${key}. Count: ${this.subscribers.get(key)!.size}`);
  }

  /**
   * Unsubscribe a handler from a specific event
   */
  public unsubscribe<T = any>(eventName: string | DomainEvents, handler: EventHandler<T>): void {
    const key = String(eventName);
    if (this.subscribers.has(key)) {
      this.subscribers.get(key)!.delete(handler);
      console.log(`[EventBus] Subscriber removed from event: ${key}. Remaining: ${this.subscribers.get(key)!.size}`);
    }
  }

  /**
   * Publish an event with a payload, executing handlers asynchronously and isolated from each other.
   * Ensures that if one subscriber fails, others still terminate cleanly and the system does not crash.
   */
  public async publish<T = any>(eventName: string | DomainEvents, payload: T): Promise<void> {
    const key = String(eventName);
    this.totalEventsPublished++;

    // Tracing and Recursion Safety Controls
    const currentStore = eventLocalStorage.getStore();
    const traceId = currentStore?.traceId || `trace-${Math.random().toString(36).substring(2, 11)}`;
    const currentDepth = (currentStore?.depth || 0) + 1;
    const nextChain = [...(currentStore?.eventsChain || []), key];

    const maxRecursionDepth = 5;

    if (currentDepth > maxRecursionDepth) {
      this.loopDetectionCount++;
      const errorMessage = `Event Loop Intercepted! Aborted chain: ${nextChain.join(" -> ")} at depth ${currentDepth}`;
      console.warn(`[EventBus] ${errorMessage}`);

      // Record in historical ledger
      const loopLogEntry: MonitoredEvent = {
        id: `loop-${Math.random().toString(36).substring(2, 8)}`,
        eventName: key,
        timestamp: new Date().toISOString(),
        subscriberCount: 0,
        payload: this.sanitizePayload(payload),
        status: "loop_prevented",
        errors: [errorMessage],
        successCount: 0,
        failureCount: 1,
        failures: [errorMessage],
        traceId,
        depth: currentDepth,
        eventsChain: nextChain
      };

      this.history.unshift(loopLogEntry);
      if (this.history.length > this.maxHistory) {
        this.history.pop();
      }

      // Log loop prevention directly to DB auditLogs as event_loop_prevented
      try {
        await db.insert(auditLogs).values({
          userId: 1, // System default
          userRole: "system",
          action: "event_loop_prevented",
          details: `Halted infinite event loop. Execution Chain: ${nextChain.join(" -> ")}`,
          entityType: "event_bus",
          entityId: traceId,
          newValue: JSON.stringify({
            eventName: key,
            depth: currentDepth,
            chain: nextChain,
            timestamp: new Date()
          }),
          createdAt: new Date()
        }).run();
      } catch (dbErr) {
        console.error("[EventBus] Failed to log loop prevention to database:", dbErr);
      }

      return; // Safe cut-off to prevent stack overflow or memory crash
    }

    const handlers = this.subscribers.get(key) || new Set();
    const subscriberCount = handlers.size;

    console.log(`[EventBus] Publishing event: ${key} to ${subscriberCount} subscribers (TraceId: ${traceId}, Depth: ${currentDepth}, Chain: ${nextChain.join(" -> ")}).`);

    const eventId = Math.random().toString(36).substring(2, 11);
    const errors: string[] = [];
    let processedSubscribersTimeSum = 0;

    // Execute all subscribers concurrently but safely
    const promises = Array.from(handlers).map(async (handler) => {
      this.totalSubscribersExecuted++;
      const handlerName = handler.name || "AnonymousSubscriber";
      const start = Date.now();

      try {
        // Wrap subscriber call with incremental depth scope
        await eventLocalStorage.run({ traceId, depth: currentDepth, eventsChain: nextChain }, async () => {
          await handler(payload);
        });
      } catch (err: any) {
        this.totalFailuresCount++;
        const errMsg = err?.message || String(err);
        const stack = err?.stack || "";
        console.error(`[EventBus] Subscriber [${handlerName}] failed on event ${key}:`, errMsg, stack);
        errors.push(`Subscriber [${handlerName}] failed: ${errMsg}`);

        // Persist subscriber failure directly to database (Priority C requirement)
        try {
          await db.insert(auditLogs).values({
            userId: 1, // System standard
            userRole: "system",
            action: "event_subscriber_failure",
            details: `Subscriber [${handlerName}] failed to process event [${key}]. Error: ${errMsg}`,
            entityType: "event_bus_failure",
            entityId: traceId,
            newValue: JSON.stringify({
              eventName: key,
              subscriberName: handlerName,
              error: errMsg,
              traceId,
              depth: currentDepth,
              timestamp: new Date()
            }),
            createdAt: new Date()
          }).run();
        } catch (dbErr) {
          console.error("[EventBus] Failed persisting error record to DB:", dbErr);
        }
      } finally {
        const delta = Date.now() - start;
        processedSubscribersTimeSum += delta;
        this.totalSubscriberRuntimeSumMs += delta;
        this.totalSubscriberRuntimeCount++;
      }
    });

    // Wait for all subscribers to complete
    await Promise.all(promises);

    const status = errors.length === 0 ? "success" : "failed";

    // Track in central monitoring log
    const logEntry: MonitoredEvent = {
      id: eventId,
      eventName: key,
      timestamp: new Date().toISOString(),
      subscriberCount,
      payload: this.sanitizePayload(payload),
      status,
      errors,
      successCount: subscriberCount - errors.length,
      failureCount: errors.length,
      failures: errors,
      traceId,
      depth: currentDepth,
      eventsChain: nextChain,
      averageRuntime: subscriberCount > 0 ? Math.round(processedSubscribersTimeSum / subscriberCount) : 0
    };

    this.history.unshift(logEntry);
    if (this.history.length > this.maxHistory) {
      this.history.pop();
    }
  }

  /**
   * Query the latest 100 processed events
   */
  public getHistory(): MonitoredEvent[] {
    return this.history;
  }

  /**
   * Reset stats and history
   */
  public clearHistory(): void {
    this.history = [];
    this.totalEventsPublished = 0;
    this.totalSubscribersExecuted = 0;
    this.totalFailuresCount = 0;
    this.loopDetectionCount = 0;
    this.totalSubscriberRuntimeSumMs = 0;
    this.totalSubscriberRuntimeCount = 0;
  }

  /**
   * Expose system aggregations for the Admin dashboard telemetry widgets
   */
  public getTelemetryMetrics() {
    const avgRuntime = this.totalSubscriberRuntimeCount > 0
      ? Math.round(this.totalSubscriberRuntimeSumMs / this.totalSubscriberRuntimeCount)
      : 0;

    return {
      totalEventsPublished: this.totalEventsPublished,
      totalSubscribersExecuted: this.totalSubscribersExecuted,
      totalFailures: this.totalFailuresCount,
      loopDetectionCount: this.loopDetectionCount,
      idempotencyBlocks: idempotency.getBlocksCount(),
      averageSubscriberRuntime: avgRuntime,
      cacheSize: idempotency.getCacheSize()
    };
  }

  /**
   * Quick utility to prevent circular references or massive security structures in event audits,
   * keeping logs clean.
   */
  private sanitizePayload(data: any): any {
    if (!data) return data;

    try {
      const copy = structuredClone(data);

      // Redact passwords/sensitive fields if any are present
      const redact = (obj: any) => {
        if (!obj || typeof obj !== "object") return;

        for (const k in obj) {
          if (
            k.toLowerCase().includes("password") ||
            k.toLowerCase().includes("hash") ||
            k.toLowerCase().includes("token")
          ) {
            obj[k] = "[REDACTED]";
          } else if (typeof obj[k] === "object") {
            redact(obj[k]);
          }
        }
      };

      redact(copy);
      return copy;
    } catch {
      return "[Unserializable Payload]";
    }
  }
}

export const eventBus = new EventBus();

