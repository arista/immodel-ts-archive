export interface ASTDefsFile {
  defs: Array<ASTDef>
}

export type ASTDef =
  ASTPackage |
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
