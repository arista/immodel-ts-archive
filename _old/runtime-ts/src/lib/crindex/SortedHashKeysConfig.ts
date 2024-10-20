import {SortKeyOrdering} from "./Sorting"
import {DependencyTracker} from "./DependencyTracker"

// Type parameters:
//   IK - the type of the hash index's sortable hash key
//
export interface SortedHashKeysConfig<IK> {
  name: string | null
  compare: (key1: IK, key2: IK) => SortKeyOrdering
  dependencyTracker: DependencyTracker | null | undefined
}
