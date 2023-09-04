import {UniqueKeyedIndexImpl, Entry} from "./UniqueKeyedIndexImpl"
import * as dt from "../DependencyTracker"

// A HashMap index in which a key can map to at most one Entity
export abstract class UniqueHashMapIndexImpl<E, K> extends UniqueKeyedIndexImpl<
  E,
  K
> {
  entries = new Map<K, Entry<E, K>>()

  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  getEntry(key: K): Entry<E, K> | null {
    return this.entries.get(key) || null
  }

  setEntry(key: K, entry: Entry<E, K>): void {
    this.entries.set(key, entry)
  }

  removeEntry(key: K): void {
    this.entries.delete(key)
  }
}
