import {DependencyTracker} from "./DependencyTracker"
import {Transaction} from "./Transaction"
import {ModelBase} from "./ModelBase"
import {assertNonNull} from "./assertNonNull"

export class EntityBase {
  __removed = false

  constructor(public __modelBase: ModelBase) {
  }

  __checkRemoved() {
    if (this.__removed) {
      throw new Error("Entity has been removed")
    }
  }

  __addToIndexes() {
  }

  __removeFromIndexes() {
  }

  remove() {
    this.__checkRemoved()
    this.__modelBase.withTransaction(t => {
      this.__removed = true
      this.__removeFromIndexes()
    })
  }
}
