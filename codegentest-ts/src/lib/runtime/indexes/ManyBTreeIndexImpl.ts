import {ManyKeyedIndexImpl, Entry} from "./ManyKeyedIndexImpl"
import * as dt from "../DependencyTracker"

// A BTree index in which a key can map to a set of subindexes
export abstract class ManyBTreeIndexImpl<
  E,
  K,
  IK,
  S
> extends ManyKeyedIndexImpl<E, K, IK, S> {
  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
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
