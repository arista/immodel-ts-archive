import {Index} from "./Index"
import {SortIndex} from "./SortIndex"

// Type parameters:
//   IK - the type of the indexable hash key
//   V - the value associated with the key
//
// In a "simple" hash index, the UniqueHashIndexImplConfig, the value
// is simply the entity being indexed.  In a more "complex" hash index,
// the ManyHashIndexImpl, the value is another index.
//
export interface HashIndex<IK, V> extends Index {
  has(key: IK): boolean
  tryGet(key: IK): V | null
  get(key: IK): V
  get keys(): SortIndex<IK, IK>
}
