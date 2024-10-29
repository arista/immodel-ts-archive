import * as IM from "../IModel.js"
import {SourceFile} from "./SourceFile.js"
import {Filenames} from "./Filenames.js"

export class ImportsSourceFile extends SourceFile {
  constructor(public model: IM.Model) {
    super("Imports.ts", Filenames.imports, model)
  }

  doGenerate() {
    for (const importDecl of this.model.importDeclarations) {
      const {imported, moduleName} = importDecl
      switch (imported.importedType) {
        case "DefaultImported":
          this.generateDefaultImported(imported.asDefaultImported, moduleName)
          break
        case "AllImported":
          this.generateAllImported(imported.asAllImported, moduleName)
          break
        case "NamedImporteds":
          this.generateNamedImporteds(imported.asNamedImporteds, moduleName)
          break
        default:
          const unexpected: never = imported.importedType
      }
    }

    const exportNames = [...new Set([...this.importedNames()])].sort()
    this.p(``)
    if (exportNames.length > 0) {
      if (exportNames.length === 1) {
        const name = exportNames[0]
        this.p(`export type {${name}}`)
      } else {
        this.b(`export type {`, `}`, () => {
          for (const name of exportNames) {
            this.p(`${name},`)
          }
        })
      }
    }
  }

  *importedNames(): IterableIterator<string> {
    for (const importDecl of this.model.importDeclarations) {
      yield* importDecl.imported.importedNames()
    }
  }

  generateDefaultImported(imported: IM.DefaultImported, moduleName: string) {
    const {name} = imported
    this.p(`import type ${name} from ${JSON.stringify(moduleName)}`)
  }

  generateAllImported(imported: IM.AllImported, moduleName: string) {
    const {alias} = imported
    this.p(`import type * as ${alias} from ${JSON.stringify(moduleName)}`)
  }

  generateNamedImporteds(imported: IM.NamedImporteds, moduleName: string) {
    const {importeds} = imported
    if (importeds.length > 0) {
      if (importeds.length === 1) {
        const imported = importeds[0]
        const decl = this.generateNamedImported(imported)
        this.p(`import type {${decl}} from ${JSON.stringify(moduleName)}`)
      } else {
        this.b(`import type {`, `} from ${JSON.stringify(moduleName)}`, () => {
          for (const imported of importeds) {
            const decl = this.generateNamedImported(imported)
            this.p(`${decl},`)
          }
        })
      }
    }
  }

  generateNamedImported(namedImported: IM.NamedImported): string {
    const {name, alias} = namedImported
    return alias == null ? name : `${name} as ${alias}`
  }
}
