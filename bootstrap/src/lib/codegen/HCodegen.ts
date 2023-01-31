import {CodeFiles, Codegen} from "minicodegen"
import {HM} from "../internal"
import {References} from "./References"

export class HCodegen {
  files = new CodeFiles()
  
  constructor(public model:HM.Model, public outDir:string) {
  }

  run() {
    this.generateEntities()
    this.generateEntitiesIndexFile()
    this.writeFiles()
  }
  
  static generateCode(model:HM.Model, outDir:string) {
    new HCodegen(model, outDir).run()
  }

  writeFiles() {
    this.files.write({
      rootPath: this.outDir,
      log: true,
      dryRun: false,
    })
  }

  createFileCodegen(path: string):Codegen {
    const cg = Codegen()
    cg.addToCodeFiles(this.files, path)
    return cg
  }

  generateEntities() {
    for(const entity of this.model.entities) {
      this.generateEntity(entity)
    }
  }

  generateEntity(entity:HM.Entity) {
    const cg = this.createFileCodegen(`entities/${entity.name}.ts`)
    new EntitySourceFile(cg, entity).generate()
  }

  generateEntitiesIndexFile() {
    const cg = this.createFileCodegen(`entities.ts`)
    for(const entity of this.model.entities) {
      cg.println(`export {${entity.simpleName}} from "./entities/${entity.simpleName}"`)
    }
  }
}

class EntitySourceFile {
  importedItems:Array<ImportedItem> = []
  importedItemByName = new Map<string,ImportedItem>()

  importedEntities = new Map<HM.Entity,ImportedEntity>()
  importsCodegen = Codegen()
  
  constructor(public cg:Codegen, public entity:HM.Entity) {
  }

  generateImportName(baseName:string) {
    let ix = 0
    while(true) {
      const nameToTry = (ix == 0) ? baseName : `${baseName}${ix}`
      if (!this.importedItemByName.has(nameToTry)) {
        return nameToTry
      }
      ix++
    }
  }

  importEntity(entity:HM.Entity):string {
    const existing = this.importedEntities.get(entity)
    if (existing != null) {
      return existing.localName
    }
    const localName = this.generateImportName(entity.simpleName)
    const item:ImportedEntity = {type: "ImportedEntity", entity, localName}
    this.importedEntities.set(entity, item)
    this.importedItems.push(item)
    this.importedItemByName.set(item.localName, item)
    return item.localName
  }

  generate() {
    this.cg.insert(this.importsCodegen)
    this.cg.print(`export class ${this.entity.simpleName}`)
    if (this.entity.extendsEntity != null) {
      this.cg.print(` extends ${this.importEntity(this.entity.extendsEntity)}`)
    }
    this.cg.println(` {`)
    this.cg.indent(()=>{
    })
    this.cg.println(`}`)

    this.addImports()
  }

  generateCreateProps() {
    this.cg.print(`export class ${this.entity.simpleName}CreateProps`)
    if (this.entity.extendsEntity != null) {
      this.cg.print(` extends ${this.importEntity(this.entity.extendsEntity)} abcdef`)
    }
    this.cg.println(` {`)
    this.cg.indent(()=>{
    })
    this.cg.println(`}`)
  }

  addImports() {
    let hasImport = false
    for(const item of this.importedItems) {
      hasImport = true
      switch(item.type) {
      case "ImportedEntity":
        if (item.entity.simpleName !== item.localName) {
          this.importsCodegen.println(`import {${item.entity.simpleName} as ${item.localName}} from "./${item.entity.simpleName}"`)
        }
        else {
          this.importsCodegen.println(`import {${item.entity.simpleName}} from "./${item.entity.simpleName}"`)
        }
        break
      }
    }
    if (hasImport) {
      this.importsCodegen.println("")
    }
  }
}

type ImportedItem = ImportedEntity

interface ImportedEntity {
  type: "ImportedEntity"
  entity: HM.Entity
  localName: string
}
