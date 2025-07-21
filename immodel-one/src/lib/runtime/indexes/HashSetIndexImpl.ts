// A HashSet index

import {SetIndexImpl} from "./SetIndexImpl"
import {SetIndexImplConfig} from "./SetIndexImpl"

export interface HashSetIndexImplConfig<E, A>
  extends SetIndexImplConfig<E, A> {}

export class HashSetIndexImpl<E, A> extends SetIndexImpl<
  E,
  A,
  HashSetIndexImplConfig<E, A>
> {
  entries = new Map<E, E>()

  constructor(config: HashSetIndexImplConfig<E, A>) {
    super(config)
  }

  has(entity: E): boolean {
    return this.entries.get(entity) != null
  }

  addEntity(entity: E): number {
    if (this.shouldInclude(entity)) {
      const entry = this.entries.get(entity)
      // If there is no entry for the entity, add a new one
      if (!this.has(entity)) {
        this.entries.set(entity, entity)
        this.adjustCount(1)
        this.notifyEntriesDependents()
        return 1
      }
      // If there is already an entry for that entity, that is unexpected
      else {
        throw new Error(`Assertion failed: entity has already been added`)
      }
    } else {
      return 0
    }
  }

  removeEntity(entity: E): number {
    if (this.shouldInclude(entity)) {
      const entry = this.entries.get(entity)
      if (entry != null) {
        this.entries.delete(entity)
        this.adjustCount(-1)
        this.notifyEntriesDependents()
        return -1
      } else {
        throw new Error(`Assertion failed: entity has not been added`)
      }
    } else {
      return 0
    }
  }

  getEntitiesGenerator(): IterableIterator<E> {
    return this.entries.values()
  }
}
