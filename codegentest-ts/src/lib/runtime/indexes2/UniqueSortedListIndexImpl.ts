import {UniqueKeyedIndexImpl, Entry} from "./UniqueKeyedIndexImpl"
import {UniqueKeyedIndexImplConfig} from "./UniqueKeyedIndexImpl"
import * as sorting from "../indexes/Sorting"
import {assertNonNull} from "../assertNonNull"
import type {Integer} from "../indexes/Integer"

export interface UniqueSortedListIndexImplConfig<E, K>
  extends UniqueKeyedIndexImplConfig<E, K> {
  compareKeys(key1: K, key2: K): sorting.SortKeyOrdering
}

// A SortedList index in which a key can map to at most one Entity
export class UniqueSortedListIndexImpl<E, K> extends UniqueKeyedIndexImpl<
  E,
  K,
  UniqueSortedListIndexImplConfig<E, K>
> {
  entries: Array<Entry<E, K>> = []
  getKey = (ix: Integer) => this.entries[ix].key

  constructor(config: UniqueSortedListIndexImplConfig<E, K>) {
    super(config)
  }

  getEntry(key: K): Entry<E, K> | null {
    const {found, insertionPoint} = this.insertionPoint(key)
    return found ? this.entries[insertionPoint] : null
  }

  setEntry(key: K, entry: Entry<E, K>): void {
    const {found, insertionPoint} = this.insertionPoint(key)
    this.entries.splice(insertionPoint, 0, entry)
  }

  removeEntry(key: K): void {
    const {found, insertionPoint} = this.insertionPoint(key)
    this.entries.splice(insertionPoint, 1)
  }

  insertionPoint(key: K) {
    return sorting.findOrInsertionPoint(
      key,
      this.entries.length,
      this.getKey,
      this.config.compareKeys
    )
  }

  getEntriesGenerator(): IterableIterator<Entry<E, K>> {
    return this.entries[Symbol.iterator]()
  }

  compareKeys(key1: K, key2: K): sorting.SortKeyOrdering {
    return this.config.compareKeys(key1, key2)
  }
}
