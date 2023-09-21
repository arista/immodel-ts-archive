import {ManyKeyedIndexImpl, Entry} from "./ManyKeyedIndexImpl"
import * as dt from "../DependencyTracker"

export type AllowedMapKeys = string | number | boolean | null

// A HashMap index in which a key can map to a set of subindexes
export abstract class ManyHashMapIndexImpl<
  E,
  K,
  IK,
  MK extends AllowedMapKeys,
  S
> extends ManyKeyedIndexImpl<E, K, IK, S> {
  entries = new Map<MK, Entry<S, IK>>()

  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  getEntry(key: IK): Entry<S, IK> | null {
    const mapKey = this.toMapKey(key)
    return this.entries.get(mapKey) || null
  }

  setEntry(key: IK, entry: Entry<S, IK>): void {
    const mapKey = this.toMapKey(key)
    this.entries.set(mapKey, entry)
  }

  removeEntry(key: IK): void {
    const mapKey = this.toMapKey(key)
    this.entries.delete(mapKey)
  }

  getEntriesGenerator(): IterableIterator<Entry<S, IK>> {
    return this.entries.values()
  }

  abstract toMapKey(key: IK): MK
}
