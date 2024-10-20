// Low-level interface exposed to notify an index about entities being
// added, removed, and changed.  It is assumed that some other mechanism
// is able to compute the keys from the entities
//
// Type parameters:
//   E - the type of object being indexed
//   K - the type of the potentially indexable hash or sort key
//
export interface IndexMutations<E, K> {
  toKey(obj: E): K
  addWithKey(obj: E, key: K): number
  removeWithKey(obj: E, key: K): number
  keyChanged(obj: E, oldKey: K, newKey: K): number
}
