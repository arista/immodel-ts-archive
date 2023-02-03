import * as HM from "./HModel"
import * as TS from "./TSModel"

export class TSModelBuilder {
  constructor(public src: HM.Model) {
  }

  static build(src: HM.Model) {
    return new TSModelBuilder(src).build()
  }

  build() {
    const sourceFiles:Array<TS.SourceFile> = []
    return new TS.Model({
      sourceFiles
    })
  }

  createEntitySourceFiles() {
    for (const hentity of this.src.entities) {
      this.createEntitySourceFile(hentity)
    }
  }

  createEntitySourceFile(src: HM.Entity) {
    const fileName = `${src.simpleName}`
    const entityClass = this.createEntityClass(src)
    const createProps = this.createEntityCreateProps(src)
    const ret = new TS.EntitySourceFile({
      fileName,
      entityClass,
      createProps,
    })
    return ret
  }

  createEntityClass(src: HM.Entity) {
    const ret = new TS.EntityClass({})
    return ret
  }

  createEntityCreateProps(src: HM.Entity) {
    const ret = new TS.EntityCreateProps({})
    return ret
  }
}

class SourceFile {
  imports: Array<SourceFileImport> = []
  importByImportedName = new Map<string, SourceFileImport>()
  importByExportedName = new Map<string, SourceFileImport>()
  importsBySourceFile = new Map<string, SourceFileImports>()
  importSourceFiles: Array<SourceFileImports> = []

  importFromFile(sourceFile: string, exportedName: string): string {
    const existingSourceFile = this.importsBySourceFile.get(sourceFile)
    if (existingSourceFile != null) {
      const existingImport = existingSourceFile.importByExportedName.get(exportedName)
      if (existingImport != null) {
        return existingImport.importedName
      }
    }

    const importedName = this.toUniqueImportedName(exportedName)
    const i:SourceFileImport = { sourceFile, exportedName, importedName }
    this.imports.push(i)
    this.importByImportedName.set(i.importedName, i)
    this.importByExportedName.set(i.exportedName, i)
    const sourceFileImports = this.getOrCreateImportsForSourceFile(i.sourceFile)
    sourceFileImports.addImport(i)
    return i.importedName
  }

  toUniqueImportedName(exportedName: string): string {
    for (let i = 0; true; i++) {
      const tryName = i == 0 ? exportedName : `${exportedName}${i}`
      if (!this.importByImportedName.has(tryName)) {
        return tryName
      }
    }
  }

  getOrCreateImportsForSourceFile(sourceFile: string) {
    const existing = this.importsBySourceFile.get(sourceFile)
    if (existing != null) {
      return existing
    }
    const ret = new SourceFileImports()
    this.importsBySourceFile.set(sourceFile, ret)
    this.importSourceFiles.push(ret)
    return ret
  }
}

class SourceFileImports {
  imports: Array<SourceFileImport> = []
  importByImportedName = new Map<string, SourceFileImport>()
  importByExportedName = new Map<string, SourceFileImport>()

  addImport(i:SourceFileImport) {
    this.imports.push(i)
    this.importByImportedName.set(i.importedName, i)
    this.importByExportedName.set(i.exportedName, i)
  }
}

interface SourceFileImport {
  importedName: string
  exportedName: string
  sourceFile: string
}

class EntitySourceFile extends SourceFile {
}
