// A BTree index in which a key can map to a set of subindexes

import {ManyKeyedIndexImpl, Entry} from "./ManyKeyedIndexImpl"
import {ManyKeyedIndexImplConfig} from "./ManyKeyedIndexImpl"
import * as sorting from "../indexes/Sorting"

export interface ManyBTreeIndexImplConfig<E, K, IK, S>
  extends ManyKeyedIndexImplConfig<E, K, IK, S> {
  compareKeys(key1: IK, key2: IK): sorting.SortKeyOrdering
}

export class ManyBTreeIndexImpl<E, K, IK, S> extends ManyKeyedIndexImpl<
  E,
  K,
  IK,
  S,
  ManyBTreeIndexImplConfig<E, K, IK, S>
> {
  constructor(config: ManyBTreeIndexImplConfig<E, K, IK, S>) {
    super(config)
  }

  compareKeys(key1: IK, key2: IK): sorting.SortKeyOrdering {
    return this.config.compareKeys(key1, key2)
  }

  getEntry(key: IK): Entry<S, IK> | null {
    throw new Error(`FIXME - implement this`)
  }

  setEntry(key: IK, entry: Entry<S, IK>): void {
    throw new Error(`FIXME - implement this`)
  }

  removeEntry(key: IK): void {
    throw new Error(`FIXME - implement this`)
  }

  getEntriesGenerator(): IterableIterator<Entry<S, IK>> {
    throw new Error(`FIXME - implement this`)
  }
}
