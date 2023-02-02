import {CodeFiles, Codegen} from "minicodegen"
import {HM} from "../internal"
import {Imports} from "./Imports"

export class HCodegen {
  files = new CodeFiles()

  constructor(public model: HM.Model, public outDir: string) {}

  run() {
    this.generateEntities()
    this.generateEntitiesIndexFile()
    this.writeFiles()
  }

  static generateCode(model: HM.Model, outDir: string) {
    new HCodegen(model, outDir).run()
  }

  writeFiles() {
    this.files.write({
      rootPath: this.outDir,
      log: true,
      dryRun: false,
    })
  }

  createFileCodegen(path: string): Codegen {
    const cg = Codegen()
    cg.addToCodeFiles(this.files, path)
    return cg
  }

  generateEntities() {
    for (const entity of this.model.entities) {
      this.generateEntity(entity)
    }
  }

  generateEntity(entity: HM.Entity) {
    const cg = this.createFileCodegen(`entities/${entity.name}.ts`)
    new EntitySourceFile(cg, entity).generate()
  }

  generateEntitiesIndexFile() {
    const cg = this.createFileCodegen(`entities.ts`)
    for (const entity of this.model.entities) {
      cg.println(
        `export {${entity.simpleName}} from "./entities/${entity.simpleName}"`
      )
    }
  }
}

class EntitySourceFile {
  imports = new Imports()

  constructor(public cg: Codegen, public entity: HM.Entity) {}

  generate() {
    const cg = this.cg
    cg.insert(this.imports.codegen)

    this.generateEntityClass()
    cg.println(``)
    this.generateCreateProps()

    this.imports.generateImports()
  }

  generateEntityClass() {
    const cg = this.cg
    cg.print(`export class ${this.entity.simpleName}`)
    if (this.entity.extendsEntity != null) {
      const entitySuper = this.imports.importEntity(this.entity.extendsEntity)
      cg.print(` extends ${entitySuper}`)
    }
    cg.println(` {`)
    cg.indent(() => {})
    cg.println(`}`)
  }

  generateCreateProps() {
    const cg = this.cg
    cg.print(`export class ${this.entity.simpleName}CreateProps`)
    if (this.entity.extendsEntity != null) {
      const createPropsSuper = this.imports.importEntityCreateProps(
        this.entity.extendsEntity
      )
      cg.print(` extends ${createPropsSuper}`)
    }
    cg.println(` {`)
    cg.indent(() => {})
    cg.println(`}`)
  }
}

type ImportedItem = ImportedEntity

interface ImportedEntity {
  type: "ImportedEntity"
  entity: HM.Entity
  localName: string
}
