import {ManyKeyedIndexImpl, Entry} from "./ManyKeyedIndexImpl"
import * as dt from "../DependencyTracker"

// A HashMap index in which a key can map to a set of subindexes
export abstract class ManyHashMapIndexImpl<E, K, S> extends ManyKeyedIndexImpl<
  E,
  K,
  S
> {
  entries = new Map<K, Entry<K, S>>()

  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  getEntry(key: K): Entry<K, S> | null {
    return this.entries.get(key) || null
  }

  setEntry(key: K, entry: Entry<K, S>): void {
    this.entries.set(key, entry)
  }

  removeEntry(key: K): void {
    this.entries.delete(key)
  }
}
