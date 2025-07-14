import * as IM from "./IModel"
import {CodeFiles, Codegen} from "minicodegen"
import * as cg from "./tscodegen/index"

export class IModelToTSCode {
  sourceFiles: Array<cg.SourceFile> = []

  constructor(
    public model: IM.Model,
    public outputDirectory: string,
    public typesOnly: boolean
  ) {}

  run() {
    this.createSourceFiles(this.typesOnly)
    this.writeFiles()
  }

  writeFiles() {
    const files = new CodeFiles()
    for (const sourceFile of this.sourceFiles) {
      sourceFile.generate()
      sourceFile.cg.addToCodeFiles(files, sourceFile.filename)
    }

    files.write({
      rootPath: this.outputDirectory,
      log: false,
      dryRun: false,
    })
  }

  createSourceFiles(typesOnly: boolean) {
    this.createTypesSourceFiles()
    if (!typesOnly) {
      this.createImplSourceFiles()
    }
  }

  createTypesSourceFiles() {
    if (this.model.importDeclarations.length > 0) {
      this.sourceFiles.push(new cg.ImportsSourceFile(this.model))
    }
    this.sourceFiles.push(new cg.IndexSourceFile(this.model))
    this.sourceFiles.push(new cg.ModelSourceFile(this.model))
    this.sourceFiles.push(new cg.ModelConfigSourceFile(this.model))
    this.sourceFiles.push(new cg.ModelEntitySourceFile(this.model))
    this.sourceFiles.push(new cg.ModelEntityJsonSourceFile(this.model))
    for (const entity of this.model.entities) {
      this.sourceFiles.push(new cg.EntitySourceFile(entity, this.model))
      this.sourceFiles.push(new cg.EntitiesSourceFile(entity, this.model))
      this.createEntityIndexSourceFiles(entity)
    }
    for (const domain of this.model.domains) {
      this.sourceFiles.push(new cg.DomainIndexSourceFile(domain, this.model))
      this.sourceFiles.push(new cg.DomainSourceFile(domain, this.model))
    }
  }

  createImplSourceFiles() {
    this.sourceFiles.push(new cg.ModelImplSourceFile(this.model))
    for (const entity of this.model.entities) {
      this.sourceFiles.push(new cg.EntityImplSourceFile(entity, this.model))
      this.sourceFiles.push(new cg.EntitiesImplSourceFile(entity, this.model))
      this.createEntityIndexImplSourceFiles(entity)
    }
    for (const domain of this.model.domains) {
      this.sourceFiles.push(new cg.DomainImplSourceFile(domain, this.model))
    }
  }

  createEntityIndexSourceFiles(entity: IM.Entity) {
    for (const index of entity.declaredIndexes) {
      this.createEntityIndexSourceFile(entity, index)
    }
  }

  createEntityIndexSourceFile(entity: IM.Entity, index: IM.NamedIndex) {
    this.sourceFiles.push(
      new cg.EntityIndexSourceFile(entity, index, this.model)
    )
    if (index.index instanceof IM.KeyedIndex) {
      for (const subindex of index.index.subindexes) {
        if (subindex.aliasToSibling == null) {
          this.createEntityIndexSourceFile(entity, subindex)
        }
      }
    }
  }

  createEntityIndexImplSourceFiles(entity: IM.Entity) {
    for (const index of entity.declaredIndexes) {
      if (index.aliasToSibling == null) {
        this.createEntityIndexImplSourceFile(entity, index)
      }
    }
  }

  createEntityIndexImplSourceFile(entity: IM.Entity, index: IM.NamedIndex) {
    this.sourceFiles.push(
      new cg.EntityIndexImplSourceFile(entity, index, this.model)
    )
    if (index.index instanceof IM.KeyedIndex) {
      for (const subindex of index.index.implSubindexes) {
        if (subindex.aliasToSibling == null) {
          this.createEntityIndexImplSourceFile(entity, subindex)
        }
      }
    }
  }

  static run(src: IM.Model, outputDirectory: string, typesOnly: boolean) {
    new IModelToTSCode(src, outputDirectory, typesOnly).run()
  }
}
