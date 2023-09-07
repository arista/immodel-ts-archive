import {IndexImpl} from "./IndexImpl"
import * as dt from "../DependencyTracker"

// Superclass for indexes in which values are not accessible by a key.

export abstract class UnkeyedIndexImpl<E> extends IndexImpl<E> {
  constructor(dependencyTracker: dt.DependencyTracker) {
    super(dependencyTracker)
  }
}
