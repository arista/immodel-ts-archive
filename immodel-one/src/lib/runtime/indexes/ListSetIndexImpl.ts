// An ListSet index

import {SetIndexImpl} from "./SetIndexImpl"
import {SetIndexImplConfig} from "./SetIndexImpl"

export interface ListSetIndexImplConfig<E, A>
  extends SetIndexImplConfig<E, A> {}

export class ListSetIndexImpl<E, A> extends SetIndexImpl<
  E,
  A,
  ListSetIndexImplConfig<E, A>
> {
  entries: Array<E> = []

  constructor(config: ListSetIndexImplConfig<E, A>) {
    super(config)
  }

  has(entity: E): boolean {
    const ix = this.entries.indexOf(entity)
    return ix >= 0
  }

  addEntity(entity: E): void {
    if (this.shouldInclude(entity)) {
      // If there is no entry for the entity, add a new one
      if (!this.has(entity)) {
        this.entries.push(entity)
        this.adjustCount(1)
        this.notifyEntriesDependents()
      }
      // If there is already an entry for that entity, that is unexpected
      else {
        throw new Error(`Assertion failed: entity has already been added`)
      }
    }
  }

  removeEntity(entity: E): void {
    if (this.shouldInclude(entity)) {
      const ix = this.entries.indexOf(entity)
      if (ix >= 0) {
        this.entries.splice(ix, 1)
        this.adjustCount(-1)
        this.notifyEntriesDependents()
      } else {
        throw new Error(`Assertion failed: entity has not been added`)
      }
    }
  }

  getEntitiesGenerator(): IterableIterator<E> {
    return this.entries[Symbol.iterator]()
  }
}
