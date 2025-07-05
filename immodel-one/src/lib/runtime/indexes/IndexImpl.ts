import {DependencyTracker} from "../DependencyTracker"
import {ValueSupplier} from "../ValueSupplier"

// Runtime context information
export interface IndexImplContext {
  dependencyTracker: DependencyTracker
}

export interface IndexImplConfig<E> {
  context: IndexImplContext
  shouldInclude(entity: E): boolean
}

export abstract class IndexImpl<E, C extends IndexImplConfig<E>>
  implements Iterable<E>
{
  _count = 0

  constructor(public config: C) {}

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

  get dependencyTracker() {
    return this.config.context.dependencyTracker
  }

  shouldInclude(entity: E): boolean {
    return this.config.shouldInclude(entity)
  }

  [Symbol.iterator]() {
    return this.entities
  }

  get entities(): IterableIterator<E> {
    this.addToEntriesDependents()
    return this.getEntitiesGenerator()
  }

  get entitiesArray(): Array<E> {
    return [...this.entities]
  }

  abstract getEntitiesGenerator(): IterableIterator<E>

  abstract addEntity(entity: E): void

  abstract removeEntity(entity: E): void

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
