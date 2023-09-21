// A SortedList index in which a key can map to a set of subindexes

import {ManyKeyedIndexImpl, Entry} from "./ManyKeyedIndexImpl"
import {ManyKeyedIndexImplConfig} from "./ManyKeyedIndexImpl"
import * as sorting from "../indexes/Sorting"
import {assertNonNull} from "../assertNonNull"
import type {Integer} from "../indexes/Integer"

export interface ManySortedListIndexImplConfig<E, K, IK, S>
  extends ManyKeyedIndexImplConfig<E, K, IK, S> {
  compareKeys(key1: IK, key2: IK): sorting.SortKeyOrdering
}

export class ManySortedListIndexImpl<E, K, IK, S> extends ManyKeyedIndexImpl<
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

  insertionPoint(key: IK) {
    return sorting.findOrInsertionPoint(
      key,
      this.entries.length,
      this.getKey,
      this.config.compareKeys
    )
  }

  getEntriesGenerator(): IterableIterator<Entry<S, IK>> {
    return this.entries[Symbol.iterator]()
  }

  compareKeys(key1: IK, key2: IK): sorting.SortKeyOrdering {
    return this.config.compareKeys(key1, key2)
  }
}
