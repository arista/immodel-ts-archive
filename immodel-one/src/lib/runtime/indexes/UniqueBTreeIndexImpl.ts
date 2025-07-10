import {UniqueSortedIndexImpl} from "./UniqueSortedIndexImpl"
import {Entry} from "./UniqueMapIndexImpl"
import {UniqueSortedIndexImplConfig} from "./UniqueSortedIndexImpl"
import * as sorting from "./Sorting"

export interface UniqueBTreeIndexImplConfig<E, A, K>
  extends UniqueSortedIndexImplConfig<E, A, K> {}

// A BTree index in which a key can map to at most one Entity
export class UniqueBTreeIndexImpl<E, A, K> extends UniqueSortedIndexImpl<
  E,
  A,
  K,
  UniqueBTreeIndexImplConfig<E, A, K>
> {
  constructor(config: UniqueBTreeIndexImplConfig<E, A, K>) {
    super(config)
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

  get keys() {
    throw new Error(`FIXME - implement this`)
  }
}
