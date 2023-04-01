import {ModelBase} from "./ModelBase"

export class DomainEntitiesBase<M extends ModelBase> {
  constructor(public __model:M) {
  }
}
