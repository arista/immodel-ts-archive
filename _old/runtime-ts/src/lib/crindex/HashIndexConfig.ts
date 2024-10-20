import {IndexConfig} from "./IndexConfig"
import {SortKeyCompare} from "./Sorting"

// Type parameters:
//   K - the type of the potentially indexable hash key
//   IK - the type of the indexable hash key
//
// K vs. IK: see IndexConfig
//
export interface HashIndexConfig<K, IK, E> extends IndexConfig<K, IK, E> {
  // Flag indicating if the keys should be sorted, allowing the
  // resulting HashIndex to successfully implement the SortedKeys
  // interface.  Otherwise the methods on that interface will throw
  // an exception.  Defaults to false.  Note that if this set to true,
  // then compare must also be set, otherwise an exception will be thrown
  sortKeys?: boolean

  // If sortKeys is true, then this method must also be supplied
  compare?: SortKeyCompare<IK>
}
