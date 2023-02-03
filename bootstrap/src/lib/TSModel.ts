// Model used for code generation

import * as HM from "./HModel"

//--------------------------------------------------
// Model

export interface ModelProps {
  sourceFiles: Array<SourceFile>
}

export class Model {
  constructor(public props: ModelProps) {}
}

//--------------------------------------------------
// SourceFile

export interface SourceFileProps {
  fileName: string
}

export class SourceFile {
  constructor(public props: SourceFileProps) {}
}

//--------------------------------------------------
// SourceFileImports

export interface SourceFileImportsProps {
  importFiles: Array<SourceFileImportFile>
}

export class SourceFileImports {
  constructor(public props: SourceFileImportsProps) {}
}

//--------------------------------------------------
// SourceFileImportFile

export interface SourceFileImportFileProps {
  fileName: string
  imports: Array<SourceFileImport>
}

export class SourceFileImportFile {
  constructor(public props: SourceFileImportFileProps) {}
}

//--------------------------------------------------
// SourceFileImport

export interface SourceFileImportProps {
  exportedName: string
  importedName?: string|null
}

export class SourceFileImport {
  constructor(public props: SourceFileImportProps) {}
}

//--------------------------------------------------
// EntitySourceFile

export interface EntitySourceFileProps extends SourceFileProps {
  entityClass: EntityClass
  createProps: EntityCreateProps
}

export class EntitySourceFile extends SourceFile {
  constructor(public props: EntitySourceFileProps) {
    super(props)
  }
}

//--------------------------------------------------
// EntityClass

export interface EntityClassProps {}

export class EntityClass {
  constructor(public props: EntityClassProps) {}
}

//--------------------------------------------------
// EntityCreateProps

export interface EntityCreatePropsProps {}

export class EntityCreateProps {
  constructor(public props: EntityCreatePropsProps) {}
}
