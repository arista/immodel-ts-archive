import {IndexConfig} from "./IndexConfig"
import {SortKeyOrdering} from "./Sorting"

// Type parameters:
//   K - the type of the potentially indexable hash key
//   IK - the type of the indexable hash key
//
// K vs. IK: see IndexConfig
//
export interface HashIndexConfig<K, IK> extends IndexConfig<K, IK> {
  // If this is supplied, then the HashIndex will maintain a sorted
  // list of its keys
  compare?: ((key1: IK, key2: IK) => SortKeyOrdering) | null
}
