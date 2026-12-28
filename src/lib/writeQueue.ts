const queues = new Map<string, Promise<unknown>>();

/** Saves of the same record run one after another, in the order they were made. */
export function enqueue<T>(key: string, write: () => Promise<T>): Promise<T> {
  const next = (queues.get(key) ?? Promise.resolve()).then(write, write);
  queues.set(key, next);
  return next;
}
