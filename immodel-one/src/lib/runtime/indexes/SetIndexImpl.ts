// Superclass for indexes in which values are not accessible by a key.

import {IndexImpl} from "./IndexImpl"
import {IndexImplConfig} from "./IndexImpl"

export interface SetIndexImplConfig<E, A> extends IndexImplConfig<E, A> {}

export abstract class SetIndexImpl<
  E,
  A,
  C extends SetIndexImplConfig<E, A>,
> extends IndexImpl<E, A, C> {
  constructor(config: C) {
    super(config)
  }
}
