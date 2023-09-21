// Superclass for indexes in which values are accessible by a key.

import {IndexImpl} from "./IndexImpl"
import {IndexImplConfig} from "./IndexImpl"

export interface KeyedIndexImplConfig<E, K> extends IndexImplConfig<E> {
  toKey(entity: E): K
}

export abstract class KeyedIndexImpl<
  E,
  K,
  C extends KeyedIndexImplConfig<E, K>
> extends IndexImpl<E, C> {
  constructor(config: C) {
    super(config)
  }

  toKey(entity: E): K {
    return this.config.toKey(entity)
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
}
