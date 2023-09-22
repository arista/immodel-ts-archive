// A BTree index in which a key can map to a set of subindexes

import {ManyMapIndexImpl, Entry} from "./ManyMapIndexImpl"
import {ManyMapIndexImplConfig} from "./ManyMapIndexImpl"
import * as sorting from "./Sorting"

export interface ManyBTreeIndexImplConfig<E, K, IK, S>
  extends ManyMapIndexImplConfig<E, K, IK, S> {
  compareKeys(key1: IK, key2: IK): sorting.SortKeyOrdering
}

export class ManyBTreeIndexImpl<E, K, IK, S> extends ManyMapIndexImpl<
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
