import * as IM from "./IModel"
import {CodeFiles, Codegen} from "minicodegen"
import * as cg from "./tscodegen/index"

export class IModelToTSCode {
  sourceFiles:Array<cg.SourceFile> = []
  
  constructor(public model: IM.Model, public outputDirectory: string) {}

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
    this.createTypesSourceFiles()
    this.createImplSourceFiles()
  }

  createTypesSourceFiles() {
    this.sourceFiles.push(new cg.IndexSourceFile())
    this.sourceFiles.push(new cg.ModelSourceFile())
    this.sourceFiles.push(new cg.ModelEntitiesSourceFile(this.model))
    this.sourceFiles.push(new cg.TopLevelEntitiesIndexSourceFile(this.model))
    for(const entity of this.model.entities) {
      this.sourceFiles.push(new cg.EntitySourceFile(entity))
      this.sourceFiles.push(new cg.EntitiesSourceFile(entity))
    }
    for(const domain of this.model.domains) {
      this.sourceFiles.push(new cg.DomainIndexSourceFile(domain))
      this.sourceFiles.push(new cg.DomainSourceFile(domain))
    }
  }

  createImplSourceFiles() {
    this.sourceFiles.push(new cg.ModelImplSourceFile())
    this.sourceFiles.push(new cg.ModelEntitiesImplSourceFile(this.model))
    for(const entity of this.model.entities) {
      this.sourceFiles.push(new cg.EntityImplSourceFile(entity))
      this.sourceFiles.push(new cg.EntitiesImplSourceFile(entity))
    }
    for(const domain of this.model.domains) {
      this.sourceFiles.push(new cg.DomainImplSourceFile(domain))
    }
  }
  

  static run(src: IM.Model, outputDirectory: string) {
    new IModelToTSCode(src, outputDirectory).run()
  }
}
