import {ModelBase} from "./ModelBase"

export class EntityBase<M extends ModelBase> {
  constructor(public _m_model:M) {
  }
}
