import {ManyKeyedIndexImpl, Entry} from "./ManyKeyedIndexImpl"
import * as dt from "../DependencyTracker"
import * as sorting from "./Sorting"

// A SortedList index in which a key can map to a set of subindexes
export abstract class ManySortedListIndexImpl<
  E,
K, IK,
  S
  > extends ManyKeyedIndexImpl<E, K, IK, S> {
  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  getEntry(key: IK): Entry<S> | null {
    throw new Error(`FIXME - implement this`)
  }

  setEntry(key: IK, entry: Entry<S>): void {
    throw new Error(`FIXME - implement this`)
  }

  removeEntry(key: IK): void {
    throw new Error(`FIXME - implement this`)
  }

  abstract compareKeys(key1: IK, key2: IK): sorting.SortKeyOrdering
}
