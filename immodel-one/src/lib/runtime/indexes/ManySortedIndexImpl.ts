// A SortedList index in which a key can map to a set of subindexes

import {ManyMapIndexImpl, Entry} from "./ManyMapIndexImpl"
import {ManyMapIndexImplConfig} from "./ManyMapIndexImpl"
import * as sorting from "./Sorting"
import {assertNonNull} from "../assertNonNull"
import type {Integer} from "./Integer"

export interface ManySortedIndexImplConfig<E, A, K, IK, S>
  extends ManyMapIndexImplConfig<E, A, K, IK, S> {
  compareKeys(key1: IK, key2: IK): sorting.SortKeyOrdering
}

export abstract class ManySortedIndexImpl<
  E,
  A,
  K,
  IK,
  S,
  C extends ManySortedIndexImplConfig<E, A, K, IK, S>,
> extends ManyMapIndexImpl<E, A, K, IK, S, C> {
  entries: Array<Entry<S, IK>> = []
  getKey = (ix: Integer) => this.entries[ix]!.key

  constructor(config: C) {
    super(config)
  }

  compareKeys(key1: IK, key2: IK): sorting.SortKeyOrdering {
    return this.config.compareKeys(key1, key2)
  }
}
