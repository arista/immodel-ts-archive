import {ManyKeyedIndexImpl, Entry} from "./ManyKeyedIndexImpl"
import * as dt from "../DependencyTracker"
import * as sorting from "./Sorting"
import {assertNonNull} from "../assertNonNull"
import type {Integer} from "./Integer"

// A SortedList index in which a key can map to a set of subindexes
export abstract class ManySortedListIndexImpl<
  E,
  K,
  IK,
  S
> extends ManyKeyedIndexImpl<E, K, IK, S> {
  entries: Array<Entry<S, IK>> = []
  getKey = (ix: Integer) => this.entries[ix].key
  compare = (key1: IK, key2: IK) => this.compareKeys(key1, key2)

  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  getEntry(key: IK): Entry<S, IK> | null {
    const {found, insertionPoint} = this.insertionPoint(key)
    return found ? this.entries[insertionPoint] : null
  }

  setEntry(key: IK, entry: Entry<S, IK>): void {
    const {found, insertionPoint} = this.insertionPoint(key)
    this.entries.splice(insertionPoint, 0, entry)
  }

  removeEntry(key: IK): void {
    const {found, insertionPoint} = this.insertionPoint(key)
    this.entries.splice(insertionPoint, 1)
  }

  insertionPoint(key: IK) {
    return sorting.findOrInsertionPoint(
      key,
      this.entries.length,
      this.getKey,
      this.compare
    )
  }

  getEntriesGenerator(): IterableIterator<Entry<S, IK>> {
    return this.entries[Symbol.iterator]()
  }

  abstract compareKeys(key1: IK, key2: IK): sorting.SortKeyOrdering
}
