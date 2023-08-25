// Declarations of the data structures produced by the PEG parser

export interface GrammarRoot {
  root: ModelFile
}

export interface ModelFile {
  items: Array<ModelFileItem>
}

export type ModelFileItem = DomainItem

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

export type EntityItem = EntityIndex | EntityProperty

export interface EntityProperty {
  type: "EntityProperty"
  name: string
  requirement: PropertyRequirement | null
  propertyType: Type
  options: Array<PropertyOption> | null
}

export type PropertyRequirement = "nullable" | "nonNullAssertion"

export type PropertyOption = "computed"

export interface EntityIndex {
  type: "EntityIndex"
  name: string
  indexType: IndexType
  indexTypeOptions: Array<IndexTypeOption> | null
  properties: Array<IndexProperty> | null
  subindexes: Array<EntityIndex> | null
}

export type IndexType = "HashSet" | "HashMap" | "SortedList" | "BTree"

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

export type Type = PrimitiveType

export interface PrimitiveType {
  type: "PrimitiveType"
  typeName: PrimitiveTypeName
}

export type PrimitiveTypeName = "number" | "boolean" | "string"

export type Name = UnqualifiedName | QualifiedName

export interface UnqualifiedName {
  type: "UnqualifiedName"
  name: string
}

export interface QualifiedName {
  type: "QualifiedName"
  name: Array<string>
}

// export interface GrammarRoot {
//   root: ModelFile
// }

// export interface ModelFile {
//   items: Array<ModelFileItem>
// }

// export interface Import {
//   type: "Import"
//   name: string
//   source: string
// }

// export type ModelFileItem = DomainItem | Import

// export interface Domain {
//   type: "Domain"
//   name: string
//   items: Array<DomainItem>
// }

// export type DomainItem = Domain | Entity

// export interface Entity {
//   type: "Entity"
//   name: string
//   items: Array<EntityItem>
// }

// export type EntityItem = EntityIndex | EntityProperty

// export interface EntityProperty {
//   type: "EntityProperty"
//   name: string
//   requirement: PropertyRequirement | null
//   propertyType: Type
//   options: Array<PropertyOption> | null
// }

// export type PropertyRequirement = "nullable" | "nonNullAssertion"

// export type PropertyOption = "computed"

// export type Type = PrimitiveType

// export interface PrimitiveType {
//   type: "PrimitiveType"
//   typeName: PrimitiveTypeName
// }

// export type PrimitiveTypeName = "number" | "boolean" | "string"

// export interface EntityIndex {
//   type: "EntityIndex"
//   name: string
//   propertyName: string
//   options: Array<IndexOption> | null
//   secondaryIndexes: Array<EntityIndex> | null
// }

// export type IndexOption = "unique" | "sorted"
