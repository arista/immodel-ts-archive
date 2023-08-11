import * as IM from "./IModel"
import {CodeFiles, Codegen} from "minicodegen"

export class IModelToTSCode {
  constructor(public src: IM.Model, public outputDirectory: string) {}

  run() {
    this.createSourceFiles()
    this.writeFiles()
  }

  writeFiles() {
  }

  createSourceFiles() {
  }

  static run(src: IM.Model, outputDirectory: string) {
    new IModelToTSCode(src, outputDirectory).run()
  }
}
