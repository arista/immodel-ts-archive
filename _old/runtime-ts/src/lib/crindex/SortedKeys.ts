import {SortedIterable} from "./SortedIterable"
import {MapEntry} from "./MapEntry"

// Interface implemented by the HashIndex implementations that also
// keep their keys sorted
//
// Type parameters:
//   IK - the type of the indexable hash key
//   V - the value associated with the key
//
export interface SortedKeys<IK, V> {
  // Returns the keys in sorted order
  get sortedKeys(): SortedIterable<IK, IK>

  // Returns the values, in order of their sorted keys
  get sortedValues(): IterableIterator<V>

  // Returns the key/value pairs, in order of their sorted keys
  get sortedEntries(): IterableIterator<MapEntry<IK, V>>
}
