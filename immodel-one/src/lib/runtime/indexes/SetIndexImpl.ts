// Superclass for indexes in which values are not accessible by a key.

import {IndexImpl} from "./IndexImpl"
import {IndexImplConfig} from "./IndexImpl"

export interface SetIndexImplConfig<E> extends IndexImplConfig<E> {}

export abstract class SetIndexImpl<
  E,
  C extends SetIndexImplConfig<E>,
> extends IndexImpl<E, C> {
  constructor(config: C) {
    super(config)
  }
}
