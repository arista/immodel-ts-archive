import {Integer} from "./Integer"
import {SearchRange} from "./Sorting"
import {Index} from "./Index"

// Type parameters:
//   E - the type of entity being indexed
//   IK - the type of the indexable sort key
//
export interface SortIndex<E, IK> extends Index {
  get all(): Iterable<E>
  get first(): E | null
  get last(): E | null
  range(searchRange: SearchRange<IK>): Iterable<E>
  toArray(): Array<E>
}
