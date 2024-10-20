import {IndexMutations} from "./IndexMutations"
import {ItemSet} from "./ItemSet"

export type SimpleIndex<E, K> = ItemSet<E> &
  IndexMutations<E, K> &
  SimpleIndexAdditions<E, K>

export interface SimpleIndexAdditions<E, K> {
  toKey: (obj: E) => K
  addObject: (obj: E) => void
  removeObject: (obj: E) => void
  updateObject: <R>(obj: E, f: () => R) => R
}
