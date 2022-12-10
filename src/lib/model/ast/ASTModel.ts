export interface ParserLocation {
  offset: number
  line: number
  column: number
}

export interface ParserLocationRange {
  start: ParserLocation
  end: ParserLocation
}

export interface ASTParsedFile {
  locationByProduction: Map<any, ParserLocationRange>,
  root: ASTDefsFile
}

export interface ASTDefsFile {
  defs: Array<ASTDef>
}

export type ASTDef =
  ASTEntity

export interface ASTPackage {
  type: "Package"
  name: string
  defs: Array<ASTDef>
}

export interface ASTEntity {
  type: "Entity"
  name: string
}
