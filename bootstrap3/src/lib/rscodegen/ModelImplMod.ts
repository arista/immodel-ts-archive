import * as IM from "../IModel"
import {CodeFiles, Codegen} from "minicodegen"
import {Mod} from "./Mod"
import {Modnames} from "./Modnames"

export class ModelImplMod extends Mod {
  constructor(public model: IM.Model) {
    super(`ModelImplMod.ts`, Modnames.modelImpls())
  }

  doGenerate() {
    this.generateModelImpl()
    this.p(``)
    this.generateEntitiesImpl()
  }

  generateModelImpl() {
    this.b(`pub struct ModelImpl {`, `}`, () => {})
  }

  generateEntitiesImpl() {
    this.b(`pub struct EntitiesImpl {`, `}`, () => {})
  }
}
