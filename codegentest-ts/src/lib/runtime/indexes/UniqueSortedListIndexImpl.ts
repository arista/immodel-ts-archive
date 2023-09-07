import {UniqueKeyedIndexImpl, Entry} from "./UniqueKeyedIndexImpl"
import * as dt from "../DependencyTracker"
import * as sorting from "./Sorting"

// A SortedList index in which a key can map to at most one Entity
export abstract class UniqueSortedListIndexImpl<
  E,
  K
> extends UniqueKeyedIndexImpl<E, K> {
  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  getEntry(key: K): Entry<E> | null {
    throw new Error(`FIXME - implement this`)
  }

  setEntry(key: K, entry: Entry<E>): void {
    throw new Error(`FIXME - implement this`)
  }

  removeEntry(key: K): void {
    throw new Error(`FIXME - implement this`)
  }

  abstract compareKeys(key1: K, key2: K): sorting.SortKeyOrdering
}
