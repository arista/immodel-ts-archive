import {UniqueKeyedIndexImpl, Entry} from "./UniqueKeyedIndexImpl"
import * as dt from "../DependencyTracker"
import * as sorting from "./Sorting"
import {assertNonNull} from "../assertNonNull"
import type {Integer} from "./Integer"

// A SortedList index in which a key can map to at most one Entity
export abstract class UniqueSortedListIndexImpl<
  E,
  K
> extends UniqueKeyedIndexImpl<E, K> {
  entries: Array<Entry<E, K>> = []
  getKey = (ix: Integer) => this.entries[ix].key
  compare = (key1: K, key2: K) => this.compareKeys(key1, key2)

  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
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
      this.compare
    )
  }

  getEntriesGenerator(): IterableIterator<Entry<E, K>> {
    return this.entries[Symbol.iterator]()
  }

  abstract compareKeys(key1: K, key2: K): sorting.SortKeyOrdering
}
