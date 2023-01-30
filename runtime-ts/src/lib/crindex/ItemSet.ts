import {Integer} from "./Integer"

// The basic interface implemented by all indexes.  Most indexes will
// implement additional interfaces, such as Sorted or Mapped.
export interface ItemSet<E> extends Iterable<E> {
  get count(): Integer
  get isEmpty(): boolean

  // This can only be called if the index was configured with a toKey() method
  has(item: E): boolean
}
