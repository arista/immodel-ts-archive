import {EntityBase} from "./EntityBase"

// Manages the state of a delete operation.  Deleting an entity will
// remove the entity from its indexes, and may also send notifications
// to the application, through events of afterDelete callbacks.  These steps
// occur through multiple "phases":
//
// 1) gather all the entities to be deleted, including those reached
// through a cascade-delete
// 2) remove all of those entities from the model and its indexes
// 3) notify the application of the removed entities through events or callbacks
//
// This class manages the state required to go through these phases.
export class DeleteOperation {
  // The list of entities to be deleted as part of the operation
  entities:Array<EntityBase<any>> = []

  deleteEntity(e:EntityBase<any>) {
    // Recursively prepare the list of entities to delete, including
    // those reached by cascade delete
    e._m_prepareDelete(this)

    // Reset the "marked for deletion" flag since we no longer need it
    for(const entity of this.entities) {
      entity._m_resetMarkedForDeletion()
    }

    // Remove each entity from the model
    for(const entity of this.entities) {
      entity._m_removeFromIndexes()
    }

    // FIXME - perform onDelete callbacks

    // FIXME - emit an event?
  }

  // Clear the object for reuse
  clear() {
    this.entities = []
  }

  add(e:EntityBase<any>) {
    this.entities.push(e)
  }
}
