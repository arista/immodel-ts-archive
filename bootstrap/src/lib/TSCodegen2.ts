import {HM} from "./internal"
import {CodeFiles, Codegen} from "minicodegen"

export class TSCodegen {
  sourceFiles = new Array<SourceFile>()
  filenames = new Filenames(this)

  constructor(public model:HM.Model,
              public outputDirectory: string) {
  }

  run() {
    this.sourceFiles.push(new ModelSourceFile(this))
    for(const domain of this.model.allDomains) {
      this.sourceFiles.push(new DomainSourceFile(this, domain))
    }
    this.writeFiles()
  }

  writeFiles() {
    const files = new CodeFiles()

    for(const sourceFile of this.sourceFiles) {
      sourceFile.cg.addToCodeFiles(files, sourceFile.filename)
    }

    files.write({
      rootPath: this.outputDirectory,
      log: true,
      dryRun: false,
    })
  }
  
  static generateCode(model:HM.Model, outputDirectory: string) {
    const codegen = new TSCodegen(model, outputDirectory)
    codegen.run()
  }
}

export class Filenames {
  constructor(public codegen:TSCodegen) {
  }

  get modelFilename() {
    return "Model.ts"
  }

  get entitiesFilename() {
    return "Entities.ts"
  }

  domainFilename(domain: HM.Domain) {
    return `${this.domainDirectory(domain.parentDomain)}/${domain.parentDomain}`
  }

  domainDirectory(domain: HM.Domain|null):string {
    if (domain == null) {
      return "entities"
    }
    else {
      return `${this.domainDirectory(domain.parentDomain)}/${domain.simpleName}`
    }
  }
}

class SourceFile {
  cg = Codegen()

  constructor(public codegen:TSCodegen,
              public filename:string) {
  }

  print(text: string): void {
    this.cg.print(text)
  }
  
  println(text?: string): void {
    this.cg.println(text)
  }
  
  block(startText: string, endText: string, indented:()=>void): void {
    this.cg.block(startText, endText, indented)
  }
}

class ModelSourceFile extends SourceFile {
  constructor(public codegen:TSCodegen) {
    super(codegen, codegen.filenames.modelFilename)
    this.print(`export class Model`)
    this.block(` {`, `}`, ()=>{
    })
  }
}

class EntitiesSourceFile extends SourceFile {
  constructor(public codegen:TSCodegen) {
    super(codegen, codegen.filenames.entitiesFilename)
    this.print(`export class Model`)
    this.block(` {`, `}`, ()=>{
    })
  }
}

class DomainSourceFile extends SourceFile {
  constructor(public codegen:TSCodegen, domain: HM.Domain) {
    super(codegen, codegen.filenames.domainFilename(domain))
    this.print(`export class ${domain.simpleName}`)
    this.block(` {`, `}`, ()=>{
    })
  }
}
