import {CodeFiles, Codegen} from "minicodegen"
import {Modnames} from "./Modnames"

export class Mod {
  cg = Codegen()
  filename: string

  constructor(public generatorFile: string, public modName: string) {
    this.filename = Modnames.modNameToFilename(modName)
  }

  generate() {
    // FIXME - implement this
  }
}
