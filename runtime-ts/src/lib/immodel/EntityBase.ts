import {ModelBase} from "./ModelBase"
import {DeleteOperation} from "./DeleteOperation"

export class EntityBase<M extends ModelBase> {
  // Set during deletion to make sure deletion (with cascade deletes)
  // doesn't result in a circular loop
  _m_markedForDeletion = false

  constructor(public _m_model:M) {
  }

  _m_prepareDelete(op: DeleteOperation) {
    if (!this._m_markedForDeletion) {
      this._m_markedForDeletion = true
      op.add(this)
      this._m_cascadeDeletes(op)
    }
  }

  _m_resetMarkedForDeletion() {
    this._m_markedForDeletion = false
  }

  deleteEntity() {
    this._m_model.deleteEntity(this)
  }

  // Overridden by subclasses to call _m_prepareDelete on cascade
  // delete relationships
  _m_cascadeDeletes(op: DeleteOperation) {
  }

  // Overridden by subclasses to add the entity to its indexes
  _m_addToIndexes() {
  }

  // Overridden by subclasses to remove the entity from its indexes
  _m_removeFromIndexes() {
  }
}
