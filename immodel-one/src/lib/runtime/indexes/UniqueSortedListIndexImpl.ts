import {UniqueSortedIndexImpl} from "./UniqueSortedIndexImpl"
import {Entry} from "./UniqueMapIndexImpl"
import {UniqueSortedIndexImplConfig} from "./UniqueSortedIndexImpl"
import * as sorting from "./Sorting"
import {assertNonNull} from "../assertNonNull"
import type {Integer} from "./Integer"

export interface UniqueSortedListIndexImplConfig<E, A, K>
  extends UniqueSortedIndexImplConfig<E, A, K> {}

// A SortedList index in which a key can map to at most one Entity
export class UniqueSortedListIndexImpl<E, A, K> extends UniqueSortedIndexImpl<
  E,
  A,
  K,
  UniqueSortedListIndexImplConfig<E, A, K>
> {
  entries: Array<Entry<E, K>> = []
  getKey = (ix: Integer) => this.entries[ix]!.key

  constructor(config: UniqueSortedListIndexImplConfig<E, A, K>) {
    super(config)
  }

  getEntry(key: K): Entry<E, K> | null {
    const {found, insertionPoint} = this.insertionPoint(key)
    return found ? this.entries[insertionPoint]! : null
  }

  setEntry(key: K, entry: Entry<E, K>): void {
    const {found, insertionPoint} = this.insertionPoint(key)
    this.entries.splice(insertionPoint, 0, entry)
  }

  removeEntry(key: K): void {
    const {found, insertionPoint} = this.insertionPoint(key)
    this.entries.splice(insertionPoint, 1)
  }

  getEntriesGenerator(): IterableIterator<Entry<E, K>> {
    return this.entries[Symbol.iterator]()
  }

  insertionPoint(key: K) {
    return sorting.findOrInsertionPoint(
      key,
      this.entries.length,
      this.getKey,
      this.config.compareKeys
    )
  }

  get keys() {
    const self = this
    function* yieldKeys() {
      for (const entry of self.entries) {
        yield entry.key
      }
    }
    return yieldKeys()
  }
}
