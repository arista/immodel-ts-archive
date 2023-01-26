import {DependencyTracker} from "./DependencyTracker"

// Superclass for all of the index configs
//
// Type parameters:
//   K - the type of the potentially indexable hash key
//   IK - the type of the indexable hash key
//
// K vs. IK: Typically K is the "raw" property value extracted from
// the entity, while IK is the actual value used as the hash key.  The
// "isIndexable" method determines which values of K should be
// included in the index, and "toIndexableKey" converts the value to
// IK if so.
//
// The most typical example is a nullable K, and an non-nullable IK -
// e.g., K = string|null, IK = string.  In this case, isIndexable()
// would return false for null values, and toIndexableKey() would
// return a non-null version of K.
//
export interface IndexConfig<K, IK, E> {
  name?: string | null
  isIndexable: (k: K) => boolean
  toIndexableKey: (k: K) => IK
  keysEqual: (k1: IK, k2: IK) => boolean
  dependencyTracker?: DependencyTracker
  toKey?: (e: E) => K
  onAdd?: (e: E) => void
  onRemove?: (e: E) => void
}
