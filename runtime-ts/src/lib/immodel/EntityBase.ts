import {ModelBase} from "./ModelBase"
import {DeleteOperation} from "./DeleteOperation"

export class EntityBase<M extends ModelBase> {
  // Set during deletion to make sure deletion (with cascade deletes)
  // doesn't result in a circular loop
  __markedForDeletion = false

  constructor(public __model:M) {
  }

  __prepareDelete(op: DeleteOperation) {
    if (!this.__markedForDeletion) {
      this.__markedForDeletion = true
      op.add(this)
      this.__cascadeDeletes(op)
    }
  }

  __resetMarkedForDeletion() {
    this.__markedForDeletion = false
  }

  deleteEntity() {
    this.__model.deleteEntity(this)
  }

  // Overridden by subclasses to call __prepareDelete on cascade
  // delete relationships
  __cascadeDeletes(op: DeleteOperation) {
  }

  // Overridden by subclasses to add the entity to its indexes
  __addToIndexes() {
  }

  // Overridden by subclasses to remove the entity from its indexes
  __removeFromIndexes() {
  }
}
