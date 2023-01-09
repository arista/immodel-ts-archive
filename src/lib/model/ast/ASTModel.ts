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
  entityDecls: Array<ASTEntityDecl> | null
}

export type ASTEntityDecl = ASTPropertyDecl | ASTIndexDecl | ASTRelationshipDecl

export interface ASTPropertyDecl {
  type: "PropertyDecl"
  name: string
  optional: boolean
  propertyType: string
}

export interface ASTIndexDecl {
  type: "IndexDecl"
  name: string
  properties: Array<ASTIndexProperty> | null
}

export interface ASTIndexProperty {
  name: string
  params: Array<ASTIndexPropertyParam> | null
}

export interface ASTRelationshipDecl {
  type: "RelationshipDecl"
  relationshipType: ASTRelationshipType
  name: string
  optional: boolean
  foreignEntity: string
  foreignKey: string
  primaryKey: string
  params: Array<ASTRelationshipDeclParam>
}

export type ASTRelationshipType = "has-many" | "has-one" | "belongs-to"

export type ASTRelationshipDeclParam =
  | ASTRelationshipIndexDecl
  | ASTRelationshipDependentDecl

export interface ASTRelationshipIndexDecl {
  type: "IndexDecl"
  properties: Array<ASTIndexProperty>
}

export interface ASTRelationshipDependentDecl {
  type: "DependentDecl"
  dependent: ASTRelationshipDependentType
}

export type ASTRelationshipDependentType =
  | "dependent-destroy"
  | "dependent-nullify"
  | "dependent-ignore"

export type ASTIndexPropertyParam =
  | "hash"
  | "uniq"
  | "sort-keys"
  | "asc"
  | "desc"
  | "with-null"
  | "null-first"
  | "null-last"
