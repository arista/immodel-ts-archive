import {DeleteOperation} from "./DeleteOperation"
import {EntityBase} from "./EntityBase"

export class ModelBase {
  deleteOperation = new DeleteOperation()

  deleteEntity(e:EntityBase<any>) {
    this.deleteOperation.deleteEntity(e)
  }
}

