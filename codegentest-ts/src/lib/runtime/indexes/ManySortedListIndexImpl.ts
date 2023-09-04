import {ManyKeyedIndexImpl, Entry} from "./ManyKeyedIndexImpl"
import * as dt from "../DependencyTracker"

// A SortedList index in which a key can map to a set of subindexes
export abstract class ManySortedListIndexImpl<
  E,
  K,
  S
> extends ManyKeyedIndexImpl<E, K, S> {
  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  getEntry(key: K): Entry<K, S> | null {
    throw new Error(`FIXME - implement this`)
  }

  setEntry(key: K, entry: Entry<K, S>): void {
    throw new Error(`FIXME - implement this`)
  }

  removeEntry(key: K): void {
    throw new Error(`FIXME - implement this`)
  }
}
