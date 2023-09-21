// A HashSet index

import {UnkeyedIndexImpl} from "./UnkeyedIndexImpl"
import {UnkeyedIndexImplConfig} from "./UnkeyedIndexImpl"
import * as dt from "../DependencyTracker"

export interface HashSetIndexImplConfig<E> extends UnkeyedIndexImplConfig<E> {}

export class HashSetIndexImpl<E> extends UnkeyedIndexImpl<E> {
  entries = new Map<E, E>()

  constructor(config: HashSetIndexImplConfig<E>) {
    super(config)
  }

  addEntity(entity: E): number {
    if (this.shouldInclude(entity)) {
      const entry = this.entries.get(entity)
      // If there is no entry with that key, add a new one
      if (entry == null) {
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
