import {ModelBase} from "./ModelBase"

export class EntitiesBase<M extends ModelBase> {
  constructor(public __model:M) {
  }
}
