import {IndexConfig} from "./IndexConfig"
import {SortKeyCompare} from "./Sorting"

// Type parameters:
//   K - the type of the potentially indexable hash key
//   IK - the type of the indexable hash key
//
// K vs. IK: see IndexConfig
//
export interface HashIndexConfig<K, IK, E> extends IndexConfig<K, IK, E> {
  // This optional method must be supplied if the resulting HashIndex
  // will successfully implement the SortedKeys interface.  Otherwise the
  // methods on that interface will throw an exception.
  compare?: SortKeyCompare<IK>
}
