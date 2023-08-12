import * as IM from "./IModel"
import {CodeFiles, Codegen} from "minicodegen"
import * as cg from "./tscodegen/index"

export class IModelToTSCode {
  sourceFiles:Array<cg.SourceFile> = []
  
  constructor(public src: IM.Model, public outputDirectory: string) {}

  run() {
    this.createSourceFiles()
    this.writeFiles()
  }

  writeFiles() {
    const files = new CodeFiles()
    for(const sourceFile of this.sourceFiles) {
      sourceFile.generate()
      sourceFile.cg.addToCodeFiles(files, sourceFile.filename)
    }

    files.write({
      rootPath: this.outputDirectory,
      log: true,
      dryRun: false,
    })
  }

  createSourceFiles() {
    this.sourceFiles.push(new cg.IndexSourceFile())
    this.sourceFiles.push(new cg.ModelSourceFile())
    this.sourceFiles.push(new cg.EntitiesSourceFile())
  }

  static run(src: IM.Model, outputDirectory: string) {
    new IModelToTSCode(src, outputDirectory).run()
  }
}
