export interface GrammarRoot {
  root: ModelFile
}

export interface ModelFile {
  items: Array<TopLevelItem>
}

export type TopLevelItem = Import | Domain | Entity

export interface Import {
  type: "Import"
  name: string
  source: string
}

export interface Domain {
  type: "Domain"
  name: string
  items: Array<DomainItem>
}

export type DomainItem = Domain | Entity

export interface Entity {
  type: "Entity"
  name: string
  extendsEntity: string | null
  items: Array<EntityItem>
}

export type EntityItem = EntityProperty | EntityIndex | EntityRelationship

export interface EntityProperty {
  type: "EntityProperty"
  name: string
  requirement: Requirement
  propertyType: Type
}

export type Requirement = "nonNull" | "nullable" | "nonNullAssertion"

export interface EntityIndex {
  type: "EntityIndex"
  index: NamedIndexDefinition
}

export interface NamedIndexDefinition {
  name: string
  index: IndexDefinition
}

export type IndexDefinition = MappedIndexDefinition | SortedIndexDefinition

export interface MappedIndexDefinition {
  type: "MappedIndexDefinition"
  property: string
  options: Array<MappedIndexOption>
  secondaryIndexes: Array<NamedIndexDefinition>
}

export type MappedIndexOption =
  | "uniq"
  | "sort-keys"
  | "sort-keys-asc"
  | "sort-keys-desc"

export interface SortedIndexDefinition {
  type: "SortedIndexDefinition"
  properties: Array<SortedIndexProperty>
}

export interface SortedIndexProperty {
  property: string
  options: Array<SortedIndexOption>
}

export type SortedIndexOption = "asc" | "desc" | "null-first" | "null-last"

export interface EntityRelationship {
  type: "EntityRelationship"
  relationshipType: RelationshipType
  name: string
  optional: boolean
  otherEntity: string
  otherKey: string
  ourKey: string
  secondaryIndexes: Array<NamedIndexDefinition>
}

export type RelationshipType = "has-many" | "has-one" | "belongs-to"

export type Type = PrimitiveType | ImportedType

export interface PrimitiveType {
  type: "PrimitiveType"
  typeName: PrimitiveTypeName
}

export type PrimitiveTypeName = "number" | "boolean" | "string"

export interface ImportedType {
  type: "ImportedType"
  name: string
}
