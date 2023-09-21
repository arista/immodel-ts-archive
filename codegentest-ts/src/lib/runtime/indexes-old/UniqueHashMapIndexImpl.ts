import {UniqueKeyedIndexImpl, Entry} from "./UniqueKeyedIndexImpl"
import * as dt from "../DependencyTracker"

export type AllowedMapKeys = string | number | boolean | null

// A HashMap index in which a key can map to at most one Entity
export abstract class UniqueHashMapIndexImpl<
  E,
  K,
  MK extends AllowedMapKeys
> extends UniqueKeyedIndexImpl<E, K> {
  entries = new Map<MK, Entry<E, K>>()

  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  getEntry(key: K): Entry<E, K> | null {
    const mapKey = this.toMapKey(key)
    return this.entries.get(mapKey) || null
  }

  setEntry(key: K, entry: Entry<E, K>): void {
    const mapKey = this.toMapKey(key)
    this.entries.set(mapKey, entry)
  }

  removeEntry(key: K): void {
    const mapKey = this.toMapKey(key)
    this.entries.delete(mapKey)
  }

  getEntriesGenerator(): IterableIterator<Entry<E, K>> {
    return this.entries.values()
  }

  abstract toMapKey(key: K): MK
}
