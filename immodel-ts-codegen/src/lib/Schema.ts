export type Schema = {
  _imports: Array<ImportDeclaration>
  _domain: Domain
}

export type Domain = {
  _kind: "Domain"
  _items: DomainItems
}

export type DomainItems = Record<string, DomainItem>

export type DomainItem = Domain | Entity

export type Entity = {
  _kind: "Entity"
  _entityExtends: Name | null
  _instanceItems: EntityInstanceItems
  _classItems: EntityClassItems
}

export type EntityInstanceItems = Record<string, EntityInstanceItem>

export type EntityClassItems = Record<string, EntityClassItem>

export type EntityInstanceItem = EntityProperty | EntityRelationship

export type EntityClassItem = EntityIndex

export interface EntityProperty {
  _kind: "EntityProperty"
  _propertyType: Type
  _options: Array<PropertyOption>
}

export type PropertyOption =
  | "optional"
  | "nullable"
  | "nonNullAssertion"
  | "mutable"
  | "computed"
  | "auto"
  | "auto-increment"
  | "auto-uuid"
  | "auto-shortuuid"
  | "auto-date"


export interface EntityIndex {
  _kind: "EntityIndex"
  _indexType: IndexType
  _indexTypeOptions: Array<IndexTypeOption>
  _properties: Array<IndexProperty>
  _filter: IndexFilter | null
  _subindexes: Subindexes
}

export type Subindexes = Record<string, EntityIndex>

export type IndexTypeOption = "unique"

export type IndexType =
  | "HashSet"
  | "ListSet"
  | "HashMap"
  | "SortedList"
  | "BTree"

export interface IndexProperty {
  _name: string
  _options: Array<IndexPropertyOption>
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
  _kind: "PrimitiveType"
  _typeName: PrimitiveTypeName
}

export type PrimitiveTypeName = "number" | "boolean" | "string" | "Date"

export interface NamedType {
  _kind: "NamedType"
  _typeName: Name
}

export type Name = UnqualifiedName | QualifiedName

export interface UnqualifiedName {
  _kind: "UnqualifiedName"
  _name: string
}

export interface QualifiedName {
  _kind: "QualifiedName"
  _name: Array<string>
}

export interface IndexFilter {
  filterType: IndexFilterType
  _exp: IndexFilterExpression
}

export type IndexFilterType = "unless" | "if"

export type IndexFilterExpression =
  | AndIndexFilterExpression
  | OrIndexFilterExpression
  | NotIndexFilterExpression
  | PropertyIndexFilterExpression

export interface AndIndexFilterExpression {
  _kind: "AndIndexFilterExpression"
  _exps: Array<IndexFilterExpression>
}

export interface OrIndexFilterExpression {
  _kind: "OrIndexFilterExpression"
  _exps: Array<IndexFilterExpression>
}

export interface NotIndexFilterExpression {
  _kind: "NotIndexFilterExpression"
  _exp: IndexFilterExpression
}

export interface PropertyIndexFilterExpression {
  _kind: "PropertyIndexFilterExpression"
  _property: string
}

export interface EntityRelationship {
  _kind: "EntityRelationship"
  _relationshipType: RelationshipType
  _name: string
  _optional: boolean
  _conditions: RelationshipConditions
  _subindexes: Array<EntityIndex> | null
}

export interface RelationshipConditions {
  _otherEntity: Name
  _otherKey: RelationshipKey
  _ourKey: RelationshipKey
}

export type RelationshipType =
  | "has-many"
  | "has-one"
  | "owns-many"
  | "owns-one"
  | "belongs-to"

export type RelationshipKey = SingleRelationshipKey | MultiRelationshipKey

export interface SingleRelationshipKey {
  _kind: "SingleRelationshipKey"
  _name: string
}

export interface MultiRelationshipKey {
  _kind: "MultiRelationshipKey"
  _names: Array<string>
}

export interface ImportDeclaration {
  _kind: "Import"
  _imported: Imported
  _moduleName: string
}

export type Imported = DefaultImported | AllImported | NamedImporteds

export interface DefaultImported {
  _kind: "DefaultImported"
  _name: string
}

export interface AllImported {
  _kind: "AllImported"
  _alias: string
}

export interface NamedImporteds {
  _kind: "NamedImporteds"
  _importeds: Array<NamedImported>
}

export interface NamedImported {
  name: string
  _alias: string | null
}
