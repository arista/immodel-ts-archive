// Declarations of the data structures produced by the PEG parser

export interface GrammarRoot {
  root: ModelFile
}

export interface ModelFile {
  items: Array<ModelFileItem>
}

export type ModelFileItem = DomainItem | ImportDeclaration

export type DomainItem = Domain | Entity

export interface Domain {
  type: "Domain"
  name: string
  items: Array<DomainItem>
}

export interface Entity {
  type: "Entity"
  name: string
  entityExtends: Name | null
  items: Array<EntityItem>
}

export type EntityItem = EntityIndex | EntityProperty | EntityRelationship

export interface EntityProperty {
  type: "EntityProperty"
  name: string
  requirement: PropertyRequirement | null
  propertyType: Type
  preOptions: Array<PropertyPreOption> | null
  options: Array<PropertyOption> | null
}

export type PropertyRequirement = "nullable" | "nonNullAssertion"

export type PropertyOption =
  | "computed"
  | "auto"
  | "auto-increment"
  | "auto-uuid"
  | "auto-shortuuid"
  | "auto-date"

export type PropertyPreOption = "mut"

export interface EntityIndex {
  type: "EntityIndex"
  name: string
  indexType: IndexType
  indexTypeOptions: Array<IndexTypeOption> | null
  properties: Array<IndexProperty> | null
  filter: IndexFilter | null
  subindexes: Array<EntityIndex> | null
}

export type IndexType =
  | "HashSet"
  | "ListSet"
  | "HashMap"
  | "SortedList"
  | "BTree"

export type IndexTypeOption = "unique"

export interface IndexProperty {
  name: string
  options: Array<IndexPropertyOption> | null
}

export type IndexPropertyOption =
  | "include-null"
  | "exclude-null"
  | "asc"
  | "desc"
  | "null-first"
  | "null-last"

export type Type = PrimitiveType | NamedType

export interface PrimitiveType {
  type: "PrimitiveType"
  typeName: PrimitiveTypeName
}

export type PrimitiveTypeName = "number" | "boolean" | "string" | "Date"

export interface NamedType {
  type: "NamedType"
  typeName: Name
}

export type Name = UnqualifiedName | QualifiedName

export interface UnqualifiedName {
  type: "UnqualifiedName"
  name: string
}

export interface QualifiedName {
  type: "QualifiedName"
  name: Array<string>
}

export interface IndexFilter {
  filterType: IndexFilterType
  exp: IndexFilterExpression
}

export type IndexFilterType = "unless" | "if"

export type IndexFilterExpression =
  | AndIndexFilterExpression
  | OrIndexFilterExpression
  | NotIndexFilterExpression
  | PropertyIndexFilterExpression

export interface AndIndexFilterExpression {
  type: "AndIndexFilterExpression"
  exps: Array<IndexFilterExpression>
}

export interface OrIndexFilterExpression {
  type: "OrIndexFilterExpression"
  exps: Array<IndexFilterExpression>
}

export interface NotIndexFilterExpression {
  type: "NotIndexFilterExpression"
  exp: IndexFilterExpression
}

export interface PropertyIndexFilterExpression {
  type: "PropertyIndexFilterExpression"
  property: string
}

export interface EntityRelationship {
  type: "EntityRelationship"
  relationshipType: RelationshipType
  name: string
  optional?: boolean
  conditions?: RelationshipConditions
  subindexes: Array<EntityIndex> | null
}

export interface RelationshipConditions {
  otherEntity: Name
  otherKey: RelationshipKey
  ourKey: RelationshipKey
}

export type RelationshipType =
  | "has-many"
  | "has-one"
  | "owns-many"
  | "owns-one"
  | "belongs-to"

export type RelationshipKey = SingleRelationshipKey | MultiRelationshipKey

export interface SingleRelationshipKey {
  type: "SingleRelationshipKey"
  name: string
}

export interface MultiRelationshipKey {
  type: "MultiRelationshipKey"
  names: Array<string>
}

export interface ImportDeclaration {
  type: "Import"
  imported: Imported
  moduleName: string
}

export type Imported = DefaultImported | AllImported | NamedImporteds

export interface DefaultImported {
  type: "DefaultImported"
  name: string
}

export interface AllImported {
  type: "AllImported"
  alias: string
}

export interface NamedImporteds {
  type: "NamedImporteds"
  importeds: Array<NamedImported>
}

export interface NamedImported {
  name: string
  alias: string | null
}
