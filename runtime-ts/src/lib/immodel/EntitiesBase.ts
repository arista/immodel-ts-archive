import {ModelBase} from "./ModelBase"

export class EntitiesBase<M extends ModelBase> {
  constructor(public _m_model:M) {
  }
}
