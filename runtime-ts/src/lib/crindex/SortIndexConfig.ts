import {IndexConfig} from "./IndexConfig"
import {SortKeyCompare} from "./Sorting"

// Configuration for a SortIndexImpl
//
// Type parameters:
//   K - the type of the potentially indexable sort key
//   IK - the type of the indexable sort key
//
// K vs. IK: see IndexConfig
//
export interface SortIndexConfig<K, IK, E> extends IndexConfig<K, IK, E> {
  compare: SortKeyCompare<IK>
}
