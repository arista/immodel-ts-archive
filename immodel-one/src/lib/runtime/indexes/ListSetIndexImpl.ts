// An ListSet index

import {SetIndexImpl} from "./SetIndexImpl"
import {SetIndexImplConfig} from "./SetIndexImpl"

export interface ListSetIndexImplConfig<E> extends SetIndexImplConfig<E> {}

export class ListSetIndexImpl<E> extends SetIndexImpl<
  E,
  ListSetIndexImplConfig<E>
> {
  entries: Array<E> = []

  constructor(config: ListSetIndexImplConfig<E>) {
    super(config)
  }

  addEntity(entity: E): void {
    if (this.shouldInclude(entity)) {
      const ix = this.entries.indexOf(entity)
      // If there is no entry with that key, add a new one
      if (ix < 0) {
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
