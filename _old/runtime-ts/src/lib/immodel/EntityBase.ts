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

  // Called by implementations to cascade a delete operation to a hasOne relationship
  __cascadeDeleteToHasOne<E>(e:E|null|undefined, op: DeleteOperation, f:(e:E, op:DeleteOperation)=>void) {
    if (e != null) {
      f(e, op)
    }
  }

  // Called by implementations to cascade a delete operation to a hasMany relationship
  __cascadeDeleteToHasMany<E>(iter:Iterable<E|null|undefined>, op: DeleteOperation, f:(e:E, op:DeleteOperation)=>void) {
    const entities = Array(...iter)
    for(const entity of entities) {
      if (entity != null) {
        f(entity, op)
      }
    }
  }

  // Overridden by subclasses to add the entity to its indexes
  __addToIndexes() {
  }

  // Overridden by subclasses to remove the entity from its indexes
  __removeFromIndexes() {
  }
}
