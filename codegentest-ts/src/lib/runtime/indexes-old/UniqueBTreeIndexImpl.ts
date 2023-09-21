import {UniqueKeyedIndexImpl, Entry} from "./UniqueKeyedIndexImpl"
import * as dt from "../DependencyTracker"

// A BTree index in which a key can map to at most one Entity
export abstract class UniqueBTreeIndexImpl<E, K> extends UniqueKeyedIndexImpl<
  E,
  K
> {
  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  getEntry(key: K): Entry<E, K> | null {
    throw new Error(`FIXME - implement this`)
  }

  setEntry(key: K, entry: Entry<E, K>): void {
    throw new Error(`FIXME - implement this`)
  }

  removeEntry(key: K): void {
    throw new Error(`FIXME - implement this`)
  }

  getEntriesGenerator(): IterableIterator<Entry<E, K>> {
    throw new Error(`FIXME - implement this`)
  }
}
