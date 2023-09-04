import * as dt from "../DependencyTracker"

// A HashMap index in which a key can map to at most one Entity
export abstract class IndexImpl<E> {
  _count = 0
  countValueSupplier: dt.ValueSupplier | null = null

  constructor(public dependencyTracker: dt.DependencyTracker) {}

  adjustCount(amount: number) {
    this._count += amount
    dt.notifyValueSupplier(countValueSupplierAccessors, this)
  }

  get count() {
    this.updateCountValueSupplier()
    return this._count
  }

  updateCountValueSupplier() {
    dt.updateValueSupplier(
      countValueSupplierAccessors,
      this,
      this.dependencyTracker
    )
  }

  abstract shouldBeIndexed(entity: E): boolean
}

const countValueSupplierAccessors: dt.ValueSupplierAccessors<IndexImpl<any>> = {
  getter: (e) => {
    return e.countValueSupplier
  },
  setter: (e, v) => {
    e.countValueSupplier = v
  },
}
