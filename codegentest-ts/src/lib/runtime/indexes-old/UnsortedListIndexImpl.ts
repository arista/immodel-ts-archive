import {UnkeyedIndexImpl} from "./UnkeyedIndexImpl"
import * as dt from "../DependencyTracker"

// An UnsortedList index
export abstract class UnsortedListIndexImpl<E> extends UnkeyedIndexImpl<E> {
  entries: Array<E> = []

  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  addEntity(entity: E): number {
    if (this.shouldInclude(entity)) {
      const ix = this.entries.indexOf(entity)
      // If there is no entry with that key, add a new one
      if (ix < 0) {
        this.entries.push(entity)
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
      const ix = this.entries.indexOf(entity)
      if (ix >= 0) {
        this.entries.splice(ix, 1)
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
    return this.entries[Symbol.iterator]()
  }
}
