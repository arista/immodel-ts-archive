import * as IM from "./IModel"
import {CodeFiles, Codegen} from "minicodegen"
import * as cg from "./rscodegen/index"

export class IModelToRSCode {
  mods: Array<cg.Mod> = []

  constructor(public model: IM.Model, public outputDirectory: string) {}

  run() {
    this.createMods()
    this.writeFiles()
  }

  writeFiles() {
    const files = new CodeFiles()
    for (const mod of this.mods) {
      mod.generate()
      mod.cg.addToCodeFiles(files, mod.filename)
    }

    files.write({
      rootPath: this.outputDirectory,
      log: true,
      dryRun: false,
    })
  }

  createMods() {
    this.mods.push(new cg.ModelMod(this.model))
  }

  static run(src: IM.Model, outputDirectory: string) {
    new IModelToRSCode(src, outputDirectory).run()
  }
}
