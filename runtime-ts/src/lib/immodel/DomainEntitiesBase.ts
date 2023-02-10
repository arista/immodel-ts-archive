import {ModelBase} from "./ModelBase"

export class DomainEntitiesBase<M extends ModelBase> {
  constructor(public _m_model:M) {
  }
}
