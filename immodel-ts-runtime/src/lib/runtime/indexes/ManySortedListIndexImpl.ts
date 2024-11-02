// A SortedList index in which a key can map to a set of subindexes

import {ManySortedIndexImpl} from "./ManySortedIndexImpl"
import {Entry} from "./ManyMapIndexImpl"
import {ManySortedIndexImplConfig} from "./ManySortedIndexImpl"
import * as sorting from "./Sorting"
import {assertNonNull} from "../assertNonNull"
import type {Integer} from "./Integer"

export interface ManySortedListIndexImplConfig<E, K, IK, S>
  extends ManySortedIndexImplConfig<E, K, IK, S> {}

export class ManySortedListIndexImpl<E, K, IK, S> extends ManySortedIndexImpl<
  E,
  K,
  IK,
  S,
  ManySortedListIndexImplConfig<E, K, IK, S>
> {
  entries: Array<Entry<S, IK>> = []
  getKey = (ix: Integer) => this.entries[ix].key

  constructor(config: ManySortedListIndexImplConfig<E, K, IK, S>) {
    super(config)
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

  getEntriesGenerator(): IterableIterator<Entry<S, IK>> {
    return this.entries[Symbol.iterator]()
  }

  insertionPoint(key: IK) {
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
