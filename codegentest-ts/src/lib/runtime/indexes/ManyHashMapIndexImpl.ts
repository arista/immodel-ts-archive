import {ManyKeyedIndexImpl, Entry} from "./ManyKeyedIndexImpl"
import * as dt from "../DependencyTracker"

// A HashMap index in which a key can map to a set of subindexes
export abstract class ManyHashMapIndexImpl<E, K, IK, S> extends ManyKeyedIndexImpl<
  E,
K, IK,
  S
> {
  entries = new Map<IK, Entry<S>>()

  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  getEntry(key: IK): Entry<S> | null {
    return this.entries.get(key) || null
  }

  setEntry(key: IK, entry: Entry<S>): void {
    this.entries.set(key, entry)
  }

  removeEntry(key: IK): void {
    this.entries.delete(key)
  }
}
