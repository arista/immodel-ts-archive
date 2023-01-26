import {Integer} from "./Integer"
import {insertionPoint} from "./Sorting"
import {SortedHashKeysConfig} from "./SortedHashKeysConfig"
import {ArrayRangeIterator} from "./ArrayRangeIterator"
import {ValueSupplier} from "./DependencyTracker"
import {SortedIterableImpl} from "./SortedIterableImpl"
import {SortedIterable} from "./SortedIterable"

// The keys of a HashIndex, kept sorted and exposed through the
// SortIndex interface.  The HashIndexConfig must implement compare()
// in order to maintain a SortedHashKeys.
export class SortedHashKeys<IK> {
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

  toSortedIterable(): SortedIterable<IK, IK> {
    this.contentAccessed()
    return new SortedIterableImpl(
      this.entries.length,
      this._getElem,
      this._getElem,
      this.compare
    )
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
