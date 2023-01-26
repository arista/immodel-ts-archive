import {Integer} from "./Integer"

// Defines several methods that operate over an Iterator, in many
// cases returning an iterator.  For example:
//
// iter.filter(v=>v > 10).map(v=>v * 2).forEach(v=>console.log(v))
export interface ChainableIterable<E> extends Iterable<E> {
  // Returns the first value returned by the iterator, null if the iterator is done
  first: E | null

  // Returns the number of values returned by the iterator until it is done
  count: Integer

  // Returns true if the iterator is already done
  isEmpty: boolean

  // Returns the underlying Iterator
  toIterator(): Iterator<E>

  // Returns a new iterator the yields the values from this iterator
  // after applying the given function to each
  map<R>(f: (value: E) => R): ChainableIterable<R>

  // Returns a new iterator that only yields from this iterator that
  // return true when passed to the given function
  filter(f: (value: E) => boolean): ChainableIterable<E>

  // Returns a new iterator that yields at most the first "count"
  // values from this iterator
  take(count: Integer): ChainableIterable<E>

  // Returns a new iterator that yields values from this iterator
  // after skipping the first "count" values
  drop(count: Integer): ChainableIterable<E>

  // Returns a new iterator that yields values from start index
  // (inclusive) to end (exclusive).  If start is null then start is
  // considered to be 0, and if end is null it will run to the end of
  // the underlying iterator
  slice(start: Integer | null, end: Integer | null): ChainableIterable<E>

  // Runs through the underlying iterator and returns the first value
  // that returns true for the given function
  find(f: (value: E) => boolean): E | null

  // Runs through the underlying iterator and returns true if the
  // given value is yielded, testing for equality using "==="
  includes(value: E): boolean

  // Returns true if any value yielded from the underlying iterator
  // returns true for the given function.  Returns false if no values
  // are yielded.
  any(f: (value: E) => boolean): boolean

  // Returns true if every value yielded from the underlying iterator
  // returns true for the given function.  Returns true if no values
  // are yielded.
  every(f: (value: E) => boolean): boolean

  // Executes the given function for each value yielded by the
  // underlying iterator
  forEach(f: (value: E) => any): void

  // Executes the given function for each value yielded by the
  // underlying iterator, passing in both the value and the 0-based
  // index of the value.
  forEachWithIndex(f: (value: E, index: Integer) => any): void

  // Returns a string formed by converting every value yielded by the
  // underlying iterator into a String, and joining the strings
  // together with the given separator between each consecutive pair.
  // The strings are formed by calling String(value).  The separator
  // defaults to ","
  join(separator?: string): string

  // Applies each value yielded by the underlying iterator to the
  // given function, passing in the current "acc" value.  The value
  // returned by the function becomes the new "acc" value.  The "acc"
  // Is initialized with "initialAcc", and its final value is returned.
  reduce<T>(f: (acc: T, value: E) => T, initialAcc: T): T

  // Converts the iterator's items to an Array, using Array.from(iterator)
  toArray(): Array<E>

  // Converts the iterator's items to a Set, using Array.from(iterator)
  toSet(): Set<E>

  // Converts the iterator's items to a Map, running each yielded
  // value through the toKey and toValue functions to form the
  // key/value pairs to be added to the Map
  toMap<K, V>(toKey: (value: E) => K, toValue: (value: E) => V): Map<K, V>
}
