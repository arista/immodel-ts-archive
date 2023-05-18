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
  extendsEntity: string | null
  items: Array<EntityItem>
}

export type EntityItem = EntityProperty

export interface EntityProperty {
  type: "EntityProperty"
  name: string
  requirement: Requirement
  propertyType: Type
}

export type Requirement = "nonNull" | "nullable" | "nonNullAssertion"

export type Type = PrimitiveType

export interface PrimitiveType {
  type: "PrimitiveType"
  typeName: PrimitiveTypeName
}

export type PrimitiveTypeName = "number" | "boolean" | "string"
