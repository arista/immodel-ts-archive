import {Integer} from "./Integer"
import {IndexImpl} from "./IndexImpl"
import {insertionPoint} from "./Sorting"
import {ArrayRangeIterator} from "./ArrayRangeIterator"
import {SortIndexConfig} from "./SortIndexConfig"
import {IndexMutations} from "./IndexMutations"
import {Sorted} from "./Sorted"
import {SortedIterable} from "./SortedIterable"
import {SortedIterableImpl} from "./SortedIterableImpl"
import {ChainableIterable} from "./ChainableIterable"
import {ItemSetMutations} from "./ItemSetMutations"

// Index implementing a SortIndex, exposing values as a Sorted.
//
// Applications should call createSortIndex rather than creating
// new instances themselves.
//
// Type parameters:
//   E - the type of entity being indexed
//   K - the type of the potentially indexable sort key
//   IK - the type of the indexable sort key
//
// K vs. IK: see IndexConfig
//

export function createSortIndex<E, K, IK>(
  config: SortIndexConfig<K, IK, E>
): Sorted<IK, E> & IndexMutations<E, K> & ItemSetMutations<E> {
  return new SortIndexImpl(config)
}

export class SortIndexImpl<E, K, IK>
  extends IndexImpl<E, K, IK, SortIndexConfig<K, IK, E>>
  implements Sorted<IK, E>, ItemSetMutations<E>
{
  entries: Array<SortIndexEntry<E, IK>> = []
  _getKey = (ix: Integer) => this.entries[ix].key
  _getElem = (ix: Integer) => this.entries[ix].entity

  constructor(config: SortIndexConfig<K, IK, E>) {
    super(config)
  }

  get compare() {
    return this.config.compare
  }

  insertionPoint(key: IK): Integer {
    return insertionPoint(key, this.entries.length, this._getKey, this.compare)
  }

  entityIsAt(entity: E, ix: Integer) {
    return ix < this.entries.length && this.entries[ix].entity === entity
  }

  areAdjacentIndexes(ix1: Integer, ix2: Integer) {
    const diff = ix1 - ix2
    return diff >= -1 && diff <= 1
  }

  //--------------------------------------------------
  // IndexImpl methods

  addEntityWithKey(entity: E, key: IK, originalKey: K) {
    const ix = this.insertionPoint(key)
    if (!this.entityIsAt(entity, ix)) {
      const entry = new SortIndexEntry(key, entity)
      this.entries.splice(ix, 0, entry)
      this.contentChanged()
      return 1
    } else {
      return 0
    }
  }

  removeEntityWithKey(entity: E, key: IK, originalKey: K) {
    const ix = this.insertionPoint(key)
    if (this.entityIsAt(entity, ix)) {
      this.entries.splice(ix, 1)
      this.contentChanged()
      return -1
    } else {
      return 0
    }
  }

  changeEntityWithKey(
    entity: E,
    oldKey: IK,
    newKey: IK,
    originalOldKey: K,
    originalNewKey: K
  ) {
    const oldIx = this.insertionPoint(oldKey)
    const newIx = this.insertionPoint(newKey)

    if (this.entityIsAt(entity, oldIx)) {
      const entry = this.entries[oldIx]
      entry.key = newKey

      // We don't need to move the entry if it's just going to end up
      // in the same place
      if (newIx !== oldIx && newIx !== oldIx + 1) {
        this.entries.splice(oldIx, 1)
        // If the old removed entry came before the new entry's
        // position, then the new entry will move back one
        const actualNewIx = oldIx < newIx ? newIx - 1 : newIx
        this.entries.splice(actualNewIx, 0, entry)

        this.contentChanged()
      }
    }

    return 0
  }

  //----------------------------------------
  // Iterators

  toSortedIterable(): SortedIterableImpl<IK, E> {
    this.contentAccessed()
    return new SortedIterableImpl(
      this.entries.length,
      this._getKey,
      this._getElem,
      this.compare
    )
  }

  [Symbol.iterator](): Iterator<E> {
    return this.toIterator()
  }

  toIterator(): Iterator<E> {
    return this.toSortedIterable().toIterator()
  }

  //----------------------------------------
  // ItemSet methods

  get count(): Integer {
    return super.count
  }

  get isEmpty(): boolean {
    return super.isEmpty
  }

  has(item: E): boolean {
    if (this.config.toKey == null) {
      throw new Error(
        `This index has not been configured to handle the has() call`
      )
    }
    const key = this.config.toKey(item)
    if (!this.config.isIndexable(key)) {
      return false
    }
    const ikey = this.config.toIndexableKey(key)
    // Get an iterator over that key and see if any items match
    return this.toSortedIterable()
      .eq(ikey)
      .any((v) => v === item)
  }

  //----------------------------------------
  // SortedIterable methods

  lt(value: IK): SortedIterable<IK, E> {
    return this.toSortedIterable().lt(value)
  }

  lessThan(value: IK): SortedIterable<IK, E> {
    return this.toSortedIterable().lessThan(value)
  }

  le(value: IK): SortedIterable<IK, E> {
    return this.toSortedIterable().le(value)
  }

  lessThanOrEquals(value: IK): SortedIterable<IK, E> {
    return this.toSortedIterable().lessThanOrEquals(value)
  }

  gt(value: IK): SortedIterable<IK, E> {
    return this.toSortedIterable().gt(value)
  }

  greaterThan(value: IK): SortedIterable<IK, E> {
    return this.toSortedIterable().greaterThan(value)
  }

  ge(value: IK): SortedIterable<IK, E> {
    return this.toSortedIterable().ge(value)
  }

  greaterThanOrEquals(value: IK): SortedIterable<IK, E> {
    return this.toSortedIterable().greaterThanOrEquals(value)
  }

  eq(value: IK): SortedIterable<IK, E> {
    return this.toSortedIterable().eq(value)
  }

  equals(value: IK): SortedIterable<IK, E> {
    return this.toSortedIterable().equals(value)
  }

  reverse(): SortedIterable<IK, E> {
    return this.toSortedIterable().reverse()
  }

  forward(): SortedIterable<IK, E> {
    return this.toSortedIterable().forward()
  }

  //----------------------------------------
  // ChainableIterable methods

  get first(): E | null {
    return this.toSortedIterable().first
  }

  map<R>(f: (value: E) => R): ChainableIterable<R> {
    return this.toSortedIterable().map<R>(f)
  }

  filter(f: (value: E) => boolean): ChainableIterable<E> {
    return this.toSortedIterable().filter(f)
  }

  take(count: Integer): ChainableIterable<E> {
    return this.toSortedIterable().take(count)
  }

  drop(count: Integer): ChainableIterable<E> {
    return this.toSortedIterable().drop(count)
  }

  slice(start: Integer | null, end: Integer | null): ChainableIterable<E> {
    return this.toSortedIterable().slice(start, end)
  }

  find(f: (value: E) => boolean): E | null {
    return this.toSortedIterable().find(f)
  }

  includes(value: E): boolean {
    return this.toSortedIterable().includes(value)
  }

  any(f: (value: E) => boolean): boolean {
    return this.toSortedIterable().any(f)
  }

  every(f: (value: E) => boolean): boolean {
    return this.toSortedIterable().every(f)
  }

  forEach(f: (value: E) => any): void {
    return this.toSortedIterable().forEach(f)
  }

  forEachWithIndex(f: (value: E, index: Integer) => any): void {
    return this.toSortedIterable().forEachWithIndex(f)
  }

  join(separator?: string): string {
    return this.toSortedIterable().join(separator)
  }

  reduce<T>(f: (acc: T, value: E) => T, initialAcc: T): T {
    return this.toSortedIterable().reduce<T>(f, initialAcc)
  }

  toArray(): Array<E> {
    return this.toSortedIterable().toArray()
  }

  toSet(): Set<E> {
    return this.toSortedIterable().toSet()
  }

  toMap<KK, VV>(
    toKey: (value: E) => KK,
    toValue: (value: E) => VV
  ): Map<KK, VV> {
    return this.toSortedIterable().toMap(toKey, toValue)
  }
}

class SortIndexEntry<E, IK> {
  constructor(public key: IK, public entity: E) {}
}
