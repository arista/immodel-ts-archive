// Model used for code generation

//--------------------------------------------------
// Model

export class Model {
  sourceFiles:Array<SourceFile> = []
  
  constructor() {}
}

//--------------------------------------------------
// SourceFileImports

export class SourceFileImports {
  imports: Array<ImportFromSource> = []
  importByImportedName = new Map<string, ImportFromSource>()
  importByExportedName = new Map<string, ImportFromSource>()
  importsBySource = new Map<string, ImportsFromSource>()
  importSources: Array<ImportsFromSource> = []

  importFromSource(source: string, exportedName: string): string {
    const existingSource = this.importsBySource.get(source)
    if (existingSource != null) {
      const existingImport = existingSource.importByExportedName.get(exportedName)
      if (existingImport != null) {
        return existingImport.importedName
      }
    }

    const importedName = this.toUniqueImportedName(exportedName)
    const i:ImportFromSource = { source, exportedName, importedName }
    this.imports.push(i)
    this.importByImportedName.set(i.importedName, i)
    this.importByExportedName.set(i.exportedName, i)
    const sourceImports = this.getOrCreateImportsForSource(i.source)
    sourceImports.addImport(i)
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

  getOrCreateImportsForSource(source: string) {
    const existing = this.importsBySource.get(source)
    if (existing != null) {
      return existing
    }
    const ret = new ImportsFromSource()
    this.importsBySource.set(source, ret)
    this.importSources.push(ret)
    return ret
  }
}

//--------------------------------------------------
// ImportsFromSource

class ImportsFromSource {
  imports: Array<ImportFromSource> = []
  importByImportedName = new Map<string, ImportFromSource>()
  importByExportedName = new Map<string, ImportFromSource>()

  addImport(i:ImportFromSource) {
    this.imports.push(i)
    this.importByImportedName.set(i.importedName, i)
    this.importByExportedName.set(i.exportedName, i)
  }
}

//--------------------------------------------------
// ImportFromSource

export interface ImportFromSource {
  importedName: string
  exportedName: string
  source: string
}

//--------------------------------------------------
// SourceFile

export class SourceFile {
  imports = new SourceFileImports()

  constructor(public file:string) {}
}

//--------------------------------------------------
// EntitySourceFile

export class EntitySourceFile extends SourceFile {
  constructor(public file:string) {
    super(file)
  }
}
