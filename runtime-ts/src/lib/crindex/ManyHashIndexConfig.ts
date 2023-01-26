import {HashIndexConfig} from "./HashIndexConfig"
import {IndexImpl} from "./IndexImpl"
import {IndexConfig} from "./IndexConfig"
import {ItemSet} from "./ItemSet"
import {IndexMutations} from "./IndexMutations"

// Configuration structure required when building a ManyHashIndex
//
// Type parameters:
//   E - the type of entity being indexed
//   K - the type of the potentially indexable hash key
//   IK - the type of the indexable hash key
//   K2 - the type of the potentially indexable hash key for the next level of index
//   IK2 - the type of the indexable hash key for the next level of index
//   I2 - the type of the next level of index
//   C - the config type passed to the subclass constructor
//
// K vs. IK: see IndexConfig
//
// "Next level of index": a ManyHash represents a "multi-level" index.
// For example: hash Users into groups by last name, then hash each of those groups
// into smaller groups by occupation, then sort each smaller group by first name.
//
// The two hashes in that example are "Many" hashes, and the value of each is
// another index - another ManyHash for the first one, and a Sort for the second.
// These are called the "secondary indexes" of those ManyHashes, aka the "next level
// of index".  Their types are generally denoted as "I2", with key types "K2" and "IK2".
//
// The "K" key type is generally more complex for a ManyHash, because it has to both
// produce the IK for the current hash index (isIndexable / toIndexableKey), AND produce
// the "K2" for the next level of index.  So the "K" key type will generally be a
// complex structure that contains both the IK and the K2.
//

// Declaration representing the type of "secondary" index representing
// the next "level" of the index
export type SecondaryIndex<E, K2> = ItemSet<E> & IndexMutations<E, K2>

export interface ManyHashIndexConfig<
  E,
  K,
  IK,
  K2,
  IK2,
  I2 extends SecondaryIndex<E, K2>
> extends HashIndexConfig<K, IK, E> {
  createSecondaryIndex: (key: IK) => I2
  getNextKey: (key: K) => K2
  suppressDefaultValue?: boolean
}
