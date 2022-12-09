import {Integer} from "./Integer"
import {insertionPoint} from "./Sorting"
import {SortedHashKeysConfig} from "./SortedHashKeysConfig"
import {SortIndex} from "./SortIndex"
import {SearchRange} from "./Sorting"
import {ArrayRangeIterator} from "./ArrayRangeIterator"
import {searchRangeToArrayIterator} from "./Sorting"
import {ValueSupplier} from "./DependencyTracker"

// The keys of a HashIndex, kept sorted and exposed through the
// SortIndex interface.  The HashIndexConfig must implement compare()
// in order to maintain a SortedHashKeys.
export class SortedHashKeys<IK> implements SortIndex<IK, IK> {
  entries: Array<IK> = []
  _getElem = (ix: Integer) => this.entries[ix]

  constructor(public config: SortedHashKeysConfig<IK>) {}

  get compare() {
    return this.config.compare
  }

  insertionPoint(key: IK): Integer {
    return insertionPoint(key, this.entries.length, this._getElem, this.compare)
  }

  add(key: IK) {
    const ix = this.insertionPoint(key)
    this.entries.splice(ix, 0, key)
    this.contentChanged()
  }

  remove(key: IK) {
    const ix = this.insertionPoint(key)
    this.entries.splice(ix, 1)
    this.contentChanged()
  }

  //--------------------------------------------------
  // SortIndex methods

  get all() {
    this.contentAccessed()
    return new ArrayRangeIterator(this.entries.length, this._getElem)
  }

  get count() {
    this.contentAccessed()
    return this.entries.length
  }

  get empty() {
    return this.count == 0
  }

  range(searchRange: SearchRange<IK>): Iterable<IK> {
    this.contentAccessed()
    return searchRangeToArrayIterator(
      searchRange,
      this.entries.length,
      this._getElem,
      this._getElem,
      this.compare
    )
  }

  get first(): IK | null {
    this.contentAccessed()
    return this.entries.length > 0 ? this.entries[0] : null
  }

  get last(): IK | null {
    this.contentAccessed()
    return this.entries.length > 0
      ? this.entries[this.entries.length - 1]
      : null
  }

  toArray() {
    return Array.from(this.all)
  }

  //----------------------------------------
  // Dependency tracking

  get isTrackingDependencies() {
    return (
      this.config.dependencyTracker != null &&
      this.config.dependencyTracker.isTrackingDependencies
    )
  }

  // Track dependents of the index's contents
  contentDependents: ValueSupplier | null = null
  contentAccessed() {
    if (
      this.contentDependents == null &&
      this.config.dependencyTracker != null
    ) {
      this.contentDependents =
        this.config.dependencyTracker.createValueSupplier(this.config.name)
    }
    if (this.contentDependents != null) {
      this.contentDependents.valueAccessed()
    }
  }
  contentChanged() {
    if (this.contentDependents != null) {
      this.contentDependents.valueChanged()
    }
  }
}
