import {ItemSet} from "./ItemSet"
import {SortedIterable} from "./SortedIterable"

// The main interface exposed by a SortIndexImpl.
export type Sorted<IK, E> = ItemSet<E> & SortedIterable<IK, E>
