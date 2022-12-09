// Type parameters:
//   E - the type of object being indexed
//   K - the type of the potentially indexable hash or sort key
//
export interface IndexMutations<E, K> {
  add(obj: E, key: K): number
  remove(obj: E, key: K): number
  keyChanged(obj: E, oldKey: K, newKey: K): number
}
