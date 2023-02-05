// Model used for code generation

import * as HM from "./HModel"

//--------------------------------------------------
// Model

export class Model {
  sourceFiles: Array<SourceFile> = []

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
      const existingImport =
        existingSource.importByExportedName.get(exportedName)
      if (existingImport != null) {
        return existingImport.importedName
      }
    }

    const importedName = this.toUniqueImportedName(exportedName)
    const i: ImportFromSource = {source, exportedName, importedName}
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
    const ret = new ImportsFromSource(source)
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

  constructor(public source: string) {}

  addImport(i: ImportFromSource) {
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

export interface SourceFileProps {
  imports: SourceFileImports
  file: string
}

export class SourceFile {
  constructor(public props: SourceFileProps) {}

  get imports() {
    return this.props.imports
  }

  get file() {
    return this.props.file
  }
}

//--------------------------------------------------
// EntitySourceFile

export interface EntitySourceFileProps extends SourceFileProps {
  entityClassName: string
  entityClassExtends: string | null
  createPropsName: string
  createPropsExtends: string | null
}

export class EntitySourceFile extends SourceFile {
  properties: Array<EntityProperty> = []

  constructor(public props: EntitySourceFileProps) {
    super(props)
  }

  get entityClassName() {
    return this.props.entityClassName
  }

  get entityClassExtends() {
    return this.props.entityClassExtends
  }

  get createPropsName() {
    return this.props.createPropsName
  }

  get createPropsExtends() {
    return this.props.createPropsExtends
  }
}

//--------------------------------------------------
// EntityProperty

export interface EntityPropertyProps {
  name: string
  memberVariableName: string
  type: HM.Type
  requirement: HM.Requirement
}

export class EntityProperty {
  constructor(public props: EntityPropertyProps) {}

  get name() {
    return this.props.name
  }

  get memberVariableName() {
    return this.props.memberVariableName
  }

  get type() {
    return this.props.type
  }

  get requirement() {
    return this.props.requirement
  }
}

//--------------------------------------------------
// DomainIndexSourceFile

export interface DomainIndexSourceFileProps extends SourceFileProps {}

export class DomainIndexSourceFile extends SourceFile {
  entityExports: Array<DomainIndexEntityExport> = []
  domainExports: Array<DomainIndexDomainExport> = []

  constructor(public props: DomainIndexSourceFileProps) {
    super(props)
  }
}

//--------------------------------------------------
// DomainIndexEntityExport

export interface DomainIndexEntityExportProps {
  source: string
}

export class DomainIndexEntityExport {
  constructor(public props: DomainIndexEntityExportProps) {}

  get source() {
    return this.props.source
  }
}

//--------------------------------------------------
// DomainIndexDomainExport

export interface DomainIndexDomainExportProps {
  name: string
  source: string
}

export class DomainIndexDomainExport {
  constructor(public props: DomainIndexDomainExportProps) {}

  get name() {
    return this.props.name
  }

  get source() {
    return this.props.source
  }
}
