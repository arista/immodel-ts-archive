import {ModelConfigBase} from "./ModelConfigBase"
import {ModelBase} from "./ModelBase"

export type CreateModel<
  C extends ModelConfigBase = ModelConfigBase,
  M extends ModelBase = ModelBase,
> = (config: C) => M
