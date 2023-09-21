// Superclass for indexes in which values are not accessible by a key.

import {IndexImpl} from "./IndexImpl"
import {IndexImplConfig} from "./IndexImpl"
import * as dt from "../DependencyTracker"

export interface UnkeyedIndexImplConfig<E> extends IndexImplConfig<E> {}

export abstract class UnkeyedIndexImpl<E> extends IndexImpl<E> {
  constructor(config: UnkeyedIndexImplConfig<E>) {
    super(config)
  }
}
