import {DependencyTracker} from "../DependencyTracker"
import {ValueSupplier} from "../ValueSupplier"

// A HashMap index in which a key can map to at most one Entity
export abstract class IndexImpl<E> {
  _count = 0

  constructor(public dependencyTracker: DependencyTracker) {}

  adjustCount(amount: number) {
    this._count += amount
    this.notifyCountDependents()
  }

  get count() {
    this.addToCountDependents()
    return this._count
  }

  get isEmpty() {
    return this.count == 0
  }

  abstract shouldInclude(entity: E): boolean

  get entities(): IterableIterator<E> {
    this.addToEntriesDependents()
    return this.getEntitiesGenerator()
  }

  abstract getEntitiesGenerator(): IterableIterator<E>

  //--------------------------------------------------
  // Dependents to be notified if the count changes

  countDependents: ValueSupplier | null = null

  addToCountDependents() {
    const currentConsumer = this.dependencyTracker.currentConsumer
    if (currentConsumer != null) {
      if (this.countDependents == null) {
        this.countDependents = new ValueSupplier()
      }
      this.countDependents.addConsumer(currentConsumer)
    }
  }

  notifyCountDependents() {
    if (this.countDependents != null) {
      this.countDependents.notifyValueChanged()
    }
  }

  //--------------------------------------------------
  // Dependents to be notified if the direct list of entries changes

  entriesDependents: ValueSupplier | null = null

  addToEntriesDependents() {
    const currentConsumer = this.dependencyTracker.currentConsumer
    if (currentConsumer != null) {
      if (this.entriesDependents == null) {
        this.entriesDependents = new ValueSupplier()
      }
      this.entriesDependents.addConsumer(currentConsumer)
    }
  }

  notifyEntriesDependents() {
    if (this.entriesDependents != null) {
      this.entriesDependents.notifyValueChanged()
    }
  }

  //--------------------------------------------------
}
