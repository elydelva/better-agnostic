export interface BaseAdapter {
  onReady(): Promise<void>;
}

/**
 * Creates a fallback chain of adapters. When the primary adapter fails (e.g. onReady rejects),
 * the next adapter in the chain is tried. Returns a wrapper that implements BaseAdapter.
 * Consuming projects wrap their full adapter interface with fallback logic using this pattern.
 */
export function adapterChain<T extends BaseAdapter>(...adapters: T[]): T {
  if (adapters.length === 0) {
    throw new Error("adapterChain requires at least one adapter");
  }
  if (adapters.length === 1) {
    const sole = adapters[0];
    if (!sole) throw new Error("adapterChain requires at least one adapter");
    return sole;
  }

  const primary = adapters[0];
  if (!primary) throw new Error("adapterChain requires at least one adapter");

  const chain: T = {
    ...primary,
    onReady: async () => {
      for (let i = 0; i < adapters.length; i++) {
        const a = adapters[i];
        if (!a) continue;
        try {
          await a.onReady();
          return;
        } catch (err) {
          if (i === adapters.length - 1) {
            throw err;
          }
        }
      }
    },
  } as T;

  return chain;
}
