import {SearchRange} from "./Sorting"
import {SortIndex} from "./SortIndex"
import {EmptyIterator} from "./EmptyIterator"

// Type parameters:
//   E - the type of entity being indexed
//   IK - the type of the indexable sort key
//
export class EmptySortIndex<E, IK> implements SortIndex<E, IK> {
  get count() {
    return 0
  }

  get empty() {
    return true
  }

  get all() {
    return new EmptyIterator<E>()
  }

  get first() {
    return null
  }

  get last() {
    return null
  }

  range(searchRange: SearchRange<IK> | null) {
    return new EmptyIterator<E>()
  }

  toArray() {
    return []
  }
}
