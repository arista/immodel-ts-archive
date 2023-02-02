import {Codegen} from "minicodegen"
import {HM} from "../internal"

// Manages the global namespace for a file, handling the importing of
// references to other names
export class Imports {
  imports: Array<Import> = []
  importByImportedName = new Map<string, Import>()
  importsBySourceFile = new Map<string, Array<Import>>()
  sourceFiles: Array<string> = []

  cg = Codegen()

  importedEntities = new Map<HM.Entity, EntityImport>()
  importedEntityCreateProps = new Map<HM.Entity, EntityCreatePropsImport>()

  get codegen() {
    return this.cg
  }

  toUniqueImportedName(exportedName: string): string {
    for (let i = 0; true; i++) {
      const tryName = i == 0 ? exportedName : `${exportedName}${i}`
      if (!this.importByImportedName.has(tryName)) {
        return tryName
      }
    }
  }

  addImport(i: Import) {
    const {importedName, sourceFile} = i.base
    this.imports.push(i)
    this.importByImportedName.set(importedName, i)
    const sourceFileImports = this.getOrCreateImportsForSourceFile(sourceFile)
    sourceFileImports.push(i)
  }

  getOrCreateImportsForSourceFile(sourceFile: string) {
    const existing = this.importsBySourceFile.get(sourceFile)
    if (existing != null) {
      return existing
    }
    const ret: Array<Import> = []
    this.importsBySourceFile.set(sourceFile, ret)
    this.sourceFiles.push(sourceFile)
    return ret
  }

  toImportBase(exportedName: string, sourceFile: string): ImportBase {
    const importedName = this.toUniqueImportedName(exportedName)
    return {
      exportedName,
      importedName,
      sourceFile,
    }
  }

  toImportBaseFromEntityFile(
    exportedName: string,
    entity: HM.Entity
  ): ImportBase {
    const sourceFile = this.getEntitySourceFile(entity)
    return this.toImportBase(exportedName, sourceFile)
  }

  getEntitySourceFile(entity: HM.Entity): string {
    return `./${entity.simpleName}`
  }

  importEntity(entity: HM.Entity): string {
    const existing = this.importedEntities.get(entity)
    if (existing != null) {
      return existing.base.importedName
    }
    const exportedName = entity.simpleName
    const base = this.toImportBaseFromEntityFile(exportedName, entity)
    const i: EntityImport = {type: "EntityImport", entity, base}
    this.addImport(i)
    this.importedEntities.set(entity, i)
    return i.base.importedName
  }

  importEntityCreateProps(entity: HM.Entity): string {
    const existing = this.importedEntityCreateProps.get(entity)
    if (existing != null) {
      return existing.base.importedName
    }
    const exportedName = `${entity.simpleName}CreateProps`
    const base = this.toImportBaseFromEntityFile(exportedName, entity)
    const i: EntityCreatePropsImport = {
      type: "EntityCreatePropsImport",
      entity,
      base,
    }
    this.addImport(i)
    this.importedEntityCreateProps.set(entity, i)
    return i.base.importedName
  }

  generateImports() {
    const cg = this.cg
    let hasImport = false

    // Get the source files in sorted order
    const sourceFiles = [...this.sourceFiles].sort()
    for (const sourceFile of sourceFiles) {
      const sfimports = this.importsBySourceFile.get(sourceFile)
      if (sfimports != null && sfimports.length != null) {
        // Get the source file's imports in sorted order
        const imports = [...sfimports].sort((v1, v2) =>
          orderStrings(v1.base.importedName, v2.base.importedName)
        )

        if (imports.length === 1) {
          // Handle the case of a single import from a file
          const i = imports[0]
          const {importedName, exportedName} = i.base
          if (importedName === exportedName) {
            cg.println(`import {${exportedName}} from "${sourceFile}"`)
          } else {
            cg.println(
              `import {${exportedName} as ${importedName}} from "${sourceFile}"`
            )
          }
          hasImport = true
        } else {
          // Handle the case of multiple imports from a file
          cg.println(`import {`)
          cg.indent(() => {
            for (let ix = 0; ix < imports.length; ix++) {
              const i = imports[ix]
              const {importedName, exportedName} = i.base
              if (importedName === exportedName) {
                cg.print(`${exportedName}`)
              } else {
                cg.print(`${exportedName} as ${importedName}`)
              }
              if (ix < imports.length - 1) {
                cg.println(`,`)
              } else {
                cg.println(``)
              }
            }
          })
          cg.println(`} from "${sourceFile}"`)
          hasImport = true
        }
      }
    }
    // Add a separator line if there were any imports
    if (hasImport) {
      cg.println("")
    }
  }
}

type Import = EntityImport | EntityCreatePropsImport

interface ImportBase {
  importedName: string
  exportedName: string
  sourceFile: string
}

// Represents a import to another entity
interface EntityImport {
  type: "EntityImport"
  entity: HM.Entity
  base: ImportBase
}

// Represents a import to another entity's CreateProps interface
interface EntityCreatePropsImport {
  type: "EntityCreatePropsImport"
  entity: HM.Entity
  base: ImportBase
}

function orderStrings(v1: string, v2: string) {
  if (v1 < v2) return -1
  if (v1 > v2) return 1
  return 0
}
