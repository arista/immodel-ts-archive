import {UniqueKeyedIndexImpl, Entry} from "./UniqueKeyedIndexImpl"
import {UniqueKeyedIndexImplConfig} from "./UniqueKeyedIndexImpl"
import * as sorting from "../indexes/Sorting"

export interface UniqueBTreeIndexImplConfig<E, K>
  extends UniqueKeyedIndexImplConfig<E, K> {
  compareKeys(key1: K, key2: K): sorting.SortKeyOrdering
}

// A BTree index in which a key can map to at most one Entity
export class UniqueBTreeIndexImpl<E, K> extends UniqueKeyedIndexImpl<
  E,
  K,
  UniqueBTreeIndexImplConfig<E, K>
> {
  constructor(config: UniqueBTreeIndexImplConfig<E, K>) {
    super(config)
  }

  compareKeys(key1: K, key2: K): sorting.SortKeyOrdering {
    return this.config.compareKeys(key1, key2)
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
