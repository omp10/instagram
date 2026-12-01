/** Tiny change bus: services emit topics after mutations; hooks re-fetch. */
export type Topic = 'users' | 'posts' | 'comments' | 'stories' | 'messages' | 'notifications' | 'auth' | 'search'

const subs = new Map<Topic, Set<() => void>>()

export function emit(...topics: Topic[]) {
  for (const t of topics) subs.get(t)?.forEach((fn) => fn())
}

export function subscribe(topics: Topic[], fn: () => void): () => void {
  for (const t of topics) {
    if (!subs.has(t)) subs.set(t, new Set())
    subs.get(t)!.add(fn)
  }
  return () => topics.forEach((t) => subs.get(t)?.delete(fn))
}
