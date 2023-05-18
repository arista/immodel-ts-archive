// Abstract model declared by the model file

export class Model {
  entities = new Array<Entity>()
  entitiesByName = new Map<string, Entity>()
}

export class Entity {
  properties = new Array<Property>()
  propertiesByName = new Map<string, Property>()

  constructor(public name: string) {
  }
}

export class Property {
  constructor(public name: string,
              public type: PropertyType,
              public requirement: PropertyRequirement) {
  }
}

export type PropertyType = "number" | "boolean" | "string"

export type PropertyRequirement = "nonNull" | "nullable" | "nonNullAssertion"
