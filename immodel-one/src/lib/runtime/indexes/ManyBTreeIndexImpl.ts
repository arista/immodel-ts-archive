// A BTree index in which a key can map to a set of subindexes

import {ManySortedIndexImpl} from "./ManySortedIndexImpl"
import {Entry} from "./ManyMapIndexImpl"
import {ManySortedIndexImplConfig} from "./ManySortedIndexImpl"
import * as sorting from "./Sorting"

export interface ManyBTreeIndexImplConfig<E, A, K, IK, S>
  extends ManySortedIndexImplConfig<E, A, K, IK, S> {}

export class ManyBTreeIndexImpl<E, A, K, IK, S> extends ManySortedIndexImpl<
  E,
  A,
  K,
  IK,
  S,
  ManyBTreeIndexImplConfig<E, A, K, IK, S>
> {
  constructor(config: ManyBTreeIndexImplConfig<E, A, K, IK, S>) {
    super(config)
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

  get keys() {
    throw new Error(`FIXME - implement this`)
  }
}
