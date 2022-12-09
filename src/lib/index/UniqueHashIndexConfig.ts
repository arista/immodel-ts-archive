import {HashIndexConfig} from "./HashIndexConfig"

// Type parameters:
//   K - the type of the potentially indexable hash key
//   IK - the type of the indexable hash key
//
// K vs. IK: see IndexConfig
//
export interface UniqueHashIndexConfig<K, IK> extends HashIndexConfig<K, IK> {}
