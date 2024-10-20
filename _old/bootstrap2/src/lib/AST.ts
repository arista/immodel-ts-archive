// Declarations of the data structures produced by the PEG parser

export interface GrammarRoot {
  root: ModelFile
}

export interface ModelFile {
  entities: Array<Entity>
}

export interface Entity {
  type: "Entity"
  name: string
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

export type Type = PrimitiveType

export interface PrimitiveType {
  type: "PrimitiveType"
  typeName: PrimitiveTypeName
}

export type PrimitiveTypeName = "number" | "boolean" | "string"

export interface EntityIndex {
  type: "EntityIndex"
  name: string
  propertyName: string
  options: Array<IndexOption> | null
  secondaryIndexes: Array<EntityIndex> | null
}

export type IndexOption = "unique" | "sorted"
