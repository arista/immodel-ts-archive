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

  updateEntity(
    entity: E,
    oldKey: K,
    oldShouldInclude: boolean,
    newKey: K,
    newShouldInclude: boolean
  ) {
    if (oldShouldInclude && !newShouldInclude) {
      const countChange = this.removeEntityWithKey(entity, oldKey)
      this.adjustCount(countChange)
    } else if (!oldShouldInclude && newShouldInclude) {
      const countChange = this.addEntityWithKey(entity, newKey)
      this.adjustCount(countChange)
    } else if (!oldShouldInclude && !newShouldInclude) {
      // no need to do anything
    } else {
      const countChange = this.entityKeyChanged(entity, oldKey, newKey)
      this.adjustCount(countChange)
    }
  }

  abstract addEntityWithKey(entity: E, key: K): number
  abstract removeEntityWithKey(entity: E, key: K): number
  abstract entityKeyChanged(entity: E, oldKey: K, newKey: K): number

  abstract toKey(entity: E): K
}
