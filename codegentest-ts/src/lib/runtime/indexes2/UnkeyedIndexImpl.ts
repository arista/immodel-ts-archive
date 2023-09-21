// Superclass for indexes in which values are not accessible by a key.

import {IndexImpl} from "./IndexImpl"
import {IndexImplConfig} from "./IndexImpl"

export interface UnkeyedIndexImplConfig<E> extends IndexImplConfig<E> {}

export abstract class UnkeyedIndexImpl<
  E,
  C extends UnkeyedIndexImplConfig<E>
> extends IndexImpl<E, C> {
  constructor(config: C) {
    super(config)
  }
}
