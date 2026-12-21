import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLimiter } from "../limiter";

describe("createLimiter", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("inicia no máximo perSecond tarefas por segundo", async () => {
    const limit = createLimiter({ perSecond: 4, concurrency: 100 });
    let started = 0;
    const tasks = Array.from({ length: 10 }, () =>
      limit(async () => {
        started++;
      }),
    );

    await vi.advanceTimersByTimeAsync(0);
    expect(started).toBe(4);
    await vi.advanceTimersByTimeAsync(1000);
    expect(started).toBe(8);
    await vi.advanceTimersByTimeAsync(1000);
    expect(started).toBe(10);
    await Promise.all(tasks);
  });

  it("nunca roda mais que concurrency tarefas ao mesmo tempo", async () => {
    const limit = createLimiter({ perSecond: 100, concurrency: 2 });
    let active = 0;
    let maxActive = 0;
    const tasks = Array.from({ length: 6 }, () =>
      limit(async () => {
        active++;
        maxActive = Math.max(maxActive, active);
        await new Promise((r) => setTimeout(r, 50));
        active--;
      }),
    );

    await vi.advanceTimersByTimeAsync(2000);
    await Promise.all(tasks);
    expect(maxActive).toBe(2);
  });

  it("repassa o resultado e o erro da tarefa", async () => {
    const limit = createLimiter({ perSecond: 4, concurrency: 8 });
    await expect(limit(async () => 42)).resolves.toBe(42);
    await expect(limit(async () => Promise.reject(new Error("boom")))).rejects.toThrow("boom");
  });
});
