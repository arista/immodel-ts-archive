import {IndexImpl} from "./IndexImpl"

export interface Subindexes<E> extends Iterable<IndexImpl<E>> {
  [Symbol.iterator](): Iterator<IndexImpl<E>>
}
