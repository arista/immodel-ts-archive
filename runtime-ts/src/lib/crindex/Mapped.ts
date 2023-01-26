import {ItemSet} from "./ItemSet"
import {MapEntry} from "./MapEntry"

// Interface implemented by the HashIndex implementations
//
// Type parameters:
//   IK - the type of the indexable hash key
//   V - the value associated with the key
//
// In a "simple" hash index, the UniqueHashIndexImplConfig, the value
// is simply the entity being indexed.  In a more "complex" hash index,
// the ManyHashIndexImpl, the value is the index at the next "level".
//
export interface Mapped<IK, V, E> extends ItemSet<E> {
  // Returns true if there is an value for the given key
  hasKey(key: IK): boolean

  // Returns the value for the given key, or null if not found
  tryGet(key: IK): V | null

  // Returns the value for the given key, or throws an exception if
  // not found
  get(key: IK): V

  // Returns an iterator that yields all of the keys in no particular
  // order (see SortedKeys if a specific order is desired)
  get keys(): IterableIterator<IK>

  // Returns an iterator that yields all of the values in no particular
  // order (see SortedKeys if a specific order is desired)
  get values(): IterableIterator<V>

  // Returns an iterator that yields all of the key/value pairs in no particular
  // order (see SortedKeys if a specific order is desired)
  get entries(): IterableIterator<MapEntry<IK, V>>
}
