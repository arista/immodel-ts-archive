import {Integer} from "./Integer"
import {IndexImpl} from "./IndexImpl"
import {insertionPoint} from "./Sorting"
import {searchRangeToArrayIterator} from "./Sorting"
import {SearchRange} from "./Sorting"
import {ArrayRangeIterator} from "./ArrayRangeIterator"
import {SortIndexConfig} from "./SortIndexConfig"
import {SortIndex} from "./SortIndex"
import {IndexMutations} from "./IndexMutations"

// Type parameters:
//   E - the type of entity being indexed
//   K - the type of the potentially indexable sort key
//   IK - the type of the indexable sort key
//
// K vs. IK: see IndexConfig
//

export type MutableSortIndex<E, K, IK> = SortIndex<E, IK> & IndexMutations<E, K>

export function createSortIndex<E, K, IK>(
  config: SortIndexConfig<K, IK>
): MutableSortIndex<E, K, IK> {
  return new SortIndexImpl(config)
}

export class SortIndexImpl<E, K, IK>
  extends IndexImpl<E, K, IK, SortIndexConfig<K, IK>>
  implements SortIndex<E, IK>
{
  entries: Array<SortIndexEntry<E, IK>> = []
  _getKey = (ix: Integer) => this.entries[ix].key
  _getElem = (ix: Integer) => this.entries[ix].entity

  constructor(config: SortIndexConfig<K, IK>) {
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
  // SortIndex methods

  get all(): Iterable<E> {
    this.contentAccessed()
    return new ArrayRangeIterator(this.entries.length, this._getElem)
  }

  get first(): E | null {
    this.contentAccessed()
    return this.entries.length > 0 ? this.entries[0].entity : null
  }

  get last(): E | null {
    this.contentAccessed()
    return this.entries.length > 0
      ? this.entries[this.entries.length - 1].entity
      : null
  }

  range(searchRange: SearchRange<IK>): Iterable<E> {
    this.contentAccessed()
    return searchRangeToArrayIterator(
      searchRange,
      this.entries.length,
      this._getKey,
      this._getElem,
      this.compare
    )
  }

  toArray() {
    return Array.from(this.all)
  }
}

class SortIndexEntry<E, IK> {
  constructor(public key: IK, public entity: E) {}
}
