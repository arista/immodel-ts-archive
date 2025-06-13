import {UniqueMapIndexImpl, Entry} from "./UniqueMapIndexImpl"
import {UniqueMapIndexImplConfig} from "./UniqueMapIndexImpl"
import * as sorting from "./Sorting"
import {assertNonNull} from "../assertNonNull"
import type {Integer} from "./Integer"

export interface UniqueSortedIndexImplConfig<E, K>
  extends UniqueMapIndexImplConfig<E, K> {
  compareKeys(key1: K, key2: K): sorting.SortKeyOrdering
}

// A Sorted index in which a key can map to at most one Entity
export abstract class UniqueSortedIndexImpl<
  E,
  K,
  C extends UniqueSortedIndexImplConfig<E, K>,
> extends UniqueMapIndexImpl<E, K, C> {
  constructor(config: C) {
    super(config)
  }

  compareKeys(key1: K, key2: K): sorting.SortKeyOrdering {
    return this.config.compareKeys(key1, key2)
  }
}
