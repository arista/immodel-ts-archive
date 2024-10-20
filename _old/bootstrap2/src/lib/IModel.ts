// Abstract model declared by the model file

export class Model {
  entities = new Array<Entity>()
  entitiesByName = new Map<string, Entity>()
}

export class Entity {
  properties = new Properties()
  indexes = new Indexes()

  constructor(public name: string) {}
}

export class Properties {
  list = new Array<Property>()
  byName = new Map<string, Property>()
}

export class Property {
  dependentIndexes = new Array<Index>()

  constructor(
    public name: string,
    public type: PropertyType,
    public requirement: PropertyRequirement,
    public options: PropertyOptions
  ) {}
}

export interface PropertyOptions {
  computed: boolean
}

export type PropertyType = "number" | "boolean" | "string"

export type PropertyRequirement = "nonNull" | "nullable" | "nonNullAssertion"

export class Indexes {
  list = new Array<Index>()
  byName = new Map<string, Index>()
}

export class Index {
  constructor(
    public name: string,
    public property: Property,
    public options: IndexOptions,
    public secondaryIndexes: Indexes
  ) {}
}

export interface IndexOptions {
  unique: boolean
  sorted: boolean
}
