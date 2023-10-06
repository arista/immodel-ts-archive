import * as IM from "../IModel"
import {CodeFiles, Codegen} from "minicodegen"
import {Mod} from "./Mod"
import {Modnames} from "./Modnames"

export class DomainImplMod extends Mod {
  constructor(public model: IM.Model, public domain: IM.NamedDomain) {
    super(`DomainImplMod.ts`, Modnames.domainImpl(domain))
  }

  doGenerate() {}
}
