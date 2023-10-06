import * as IM from "../IModel"
import {CodeFiles, Codegen} from "minicodegen"
import {Mod} from "./Mod"
import {Modnames} from "./Modnames"

export class EntityImplMod extends Mod {
  constructor(public model: IM.Model, public entity: IM.Entity) {
    super(`EntityImplMod.ts`, Modnames.entityImpl(entity))
  }

  doGenerate() {}
}
