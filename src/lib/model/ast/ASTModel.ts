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
  locationByObject: Map<ASTObject, ParserLocationRange>
  root: ASTDefsFile
}

export type ASTObject = ASTDefsFile | ASTDef | Array<ASTDef>

export interface ASTDefsFile {
  defs: Array<ASTDef>
}

export type ASTDef = ASTPackage | ASTEntity

export interface ASTPackage {
  type: "Package"
  name: string
  defs: Array<ASTDef>
}

export interface ASTEntity {
  type: "Entity"
  name: string
  extendsEntity: string | null
}
