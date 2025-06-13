import {UniqueSortedIndexImpl} from "./UniqueSortedIndexImpl"
import {Entry} from "./UniqueMapIndexImpl"
import {UniqueSortedIndexImplConfig} from "./UniqueSortedIndexImpl"
import * as sorting from "./Sorting"

export interface UniqueBTreeIndexImplConfig<E, K>
  extends UniqueSortedIndexImplConfig<E, K> {}

// A BTree index in which a key can map to at most one Entity
export class UniqueBTreeIndexImpl<E, K> extends UniqueSortedIndexImpl<
  E,
  K,
  UniqueBTreeIndexImplConfig<E, K>
> {
  constructor(config: UniqueBTreeIndexImplConfig<E, K>) {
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
