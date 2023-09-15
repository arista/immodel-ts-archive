import {DependencyTracker} from "../DependencyTracker"
import {ValueSupplier} from "../ValueSupplier"

// A HashMap index in which a key can map to at most one Entity
export abstract class IndexImpl<E> {
  _count = 0
  countValueSupplier: ValueSupplier | null = null

  constructor(public dependencyTracker: DependencyTracker) {}

  adjustCount(amount: number) {
    this._count += amount
    this.notifyCountValueSupplier()
  }

  get count() {
    this.updateCountValueSupplier()
    return this._count
  }

  updateCountValueSupplier() {
    const currentConsumer = this.dependencyTracker.currentConsumer
    if (currentConsumer != null) {
      if (this.countValueSupplier == null) {
        this.countValueSupplier = new ValueSupplier()
      }
      this.countValueSupplier.addConsumer(currentConsumer)
    }
  }

  notifyCountValueSupplier() {
    if (this.countValueSupplier != null) {
      this.countValueSupplier.notifyValueChanged()
    }
  }

  get isEmpty() {
    return this.count == 0
  }

  abstract shouldInclude(entity: E): boolean
}
