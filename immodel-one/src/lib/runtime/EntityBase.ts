import {DependencyTracker} from "./DependencyTracker"
import {Transaction} from "./Transaction"
import {ModelImplBase} from "./ModelImplBase"
import {assertNonNull} from "./assertNonNull"

export class EntityBase {
  __removed = false
  __addedToIndexes = false

  constructor(public __modelBase: ModelImplBase<any>) {}

  __checkRemoved() {
    if (this.__removed) {
      throw new Error("Entity has been removed")
    }
  }

  __initialAddToIndexes() {
    this.__addToIndexes()
    // This flag handles the case where a property is computed in the
    // process of adding to an index, presumably because that index
    // depends on that property, and we don't want the computing of
    // the property to itself cause an index remove/add when the
    // computed property sets its value
    this.__addedToIndexes = true
  }

  __addToIndexes() {}

  __removeFromIndexes() {}

  __removeCascades() {}

  remove() {
    this.__checkRemoved()
    this.__modelBase.withTransaction((t) => {
      this.__removeCascades()
      this.__removeFromIndexes()
      this.__removed = true
    })
  }
}
