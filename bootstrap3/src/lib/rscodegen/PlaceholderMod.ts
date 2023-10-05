// A Mod representing a directory that's going to hold other Mods

import * as IM from "../IModel"
import {CodeFiles, Codegen} from "minicodegen"
import {Mod} from "./Mod"

export class PlaceholderMod extends Mod {
  constructor(modName: string) {
    super(`PlaceholderMod.ts`, modName)
  }

  doGenerate() {}
}
