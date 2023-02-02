// Model used for code generation

import * as HM from "./HModel"

//--------------------------------------------------
// Model

export interface ModelProps {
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

export interface EntityClassProps {
}

export class EntityClass {
  constructor(public props:EntityClassProps) {}
}

//--------------------------------------------------
// EntityCreateProps

export interface EntityCreatePropsProps {
}

export class EntityCreateProps {
  constructor(public props:EntityCreatePropsProps) {}
}
