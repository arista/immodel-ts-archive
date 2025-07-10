// A SortedList index in which a key can map to a set of subindexes

import {ManySortedIndexImpl} from "./ManySortedIndexImpl"
import {Entry} from "./ManyMapIndexImpl"
import {ManySortedIndexImplConfig} from "./ManySortedIndexImpl"
import * as sorting from "./Sorting"
import {assertNonNull} from "../assertNonNull"
import type {Integer} from "./Integer"

export interface ManySortedListIndexImplConfig<E, A, K, IK, S>
  extends ManySortedIndexImplConfig<E, A, K, IK, S> {}

export abstract class ManySortedListIndexImpl<
  E,
  A,
  K,
  IK,
  S,
> extends ManySortedIndexImpl<
  E,
  A,
  K,
  IK,
  S,
  ManySortedListIndexImplConfig<E, A, K, IK, S>
> {
  constructor(config: ManySortedListIndexImplConfig<E, A, K, IK, S>) {
    super(config)
  }

  getEntry(key: IK): Entry<S, IK> | null {
    const {found, insertionPoint} = this.insertionPoint(key)
    return found ? this.entries[insertionPoint]! : null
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
