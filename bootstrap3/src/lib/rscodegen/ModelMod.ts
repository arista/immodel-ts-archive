import * as IM from "../IModel"
import {CodeFiles, Codegen} from "minicodegen"
import {Mod} from "./Mod"
import {Modnames} from "./Modnames"

export class ModelMod extends Mod {
  constructor(public model: IM.Model) {
    super(`ModelMod.ts`, Modnames.model())
  }

  doGenerate() {
    // FIXME - implement this
    this.generateModel()
    this.p(``)
    this.generateEntities()
  }

  generateModel() {
    this.b(`pub struct Model {`, `}`, () => {})
  }

  generateEntities() {
    this.b(`pub struct Entities {`, `}`, () => {})
  }
}
