import {HashIndexConfig} from "./HashIndexConfig"

// Type parameters:
//   K - the type of the potentially indexable hash key
//   IK - the type of the indexable hash key
//
// K vs. IK: see IndexConfig
//
export interface UniqueHashIndexConfig<K, IK, E>
  extends HashIndexConfig<K, IK, E> {
  // If an attempt is made to add an item with the same key as an
  // existing item, then this function is called, and the item
  // returned is the one that is put into the index.
  onUniquenessViolation?: (key: IK, oldValue: E, newValue: E) => E
}
