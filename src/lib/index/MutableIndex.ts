import {Index} from "./Index"
import {IndexMutations} from "./IndexMutations"

export type MutableIndex<E, K> = Index & IndexMutations<E, K>
