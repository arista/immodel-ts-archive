import {IndexImpl} from "./IndexImpl"
import * as dt from "../DependencyTracker"

// Superclass for indexes in which values are accessible by a key.

export abstract class KeyedIndexImpl<E, K> extends IndexImpl<E> {
  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }

  addEntity(entity: E) {
    if (this.shouldInclude(entity)) {
      const key = this.toKey(entity)
      const countChange = this.addEntityWithKey(entity, key)
      this.adjustCount(countChange)
    }
  }

  removeEntity(entity: E) {
    if (this.shouldInclude(entity)) {
      const key = this.toKey(entity)
      const countChange = this.removeEntityWithKey(entity, key)
      this.adjustCount(countChange)
    }
  }

  abstract addEntityWithKey(entity: E, key: K): number
  abstract removeEntityWithKey(entity: E, key: K): number

  abstract toKey(entity: E): K
}
