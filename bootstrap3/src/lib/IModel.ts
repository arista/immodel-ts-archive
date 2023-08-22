// Abstract model declared by the model file

export class Model {
  topLevelDomain = new TopLevelDomain()
  entities = new Array<Entity>()
  entitiesByFullName = new Map<string, Entity>()
  domains = new Array<Domain>()

  constructor() {
    this.domains.push(this.topLevelDomain)
  }
}

export type ModelNamespaceItem = Domain | Entity

export class Domain {
  entities = new Array<Entity>()
  entitiesByName = new Map<string, Entity>()
  domains = new Array<NamedDomain>()
  namespaceItemsByName = new Map<string, ModelNamespaceItem>()
}

export class TopLevelDomain extends Domain {}

export class NamedDomain extends Domain {
  constructor(public name: string, public fullName: string) {
    super()
  }
}

export type DomainNamespaceItem = NamedDomain | Entity

export class Entity {
  extendsEntity: Entity | null = null
  ancestors!: Array<Entity>
  descendants!: Array<Entity>
  ancestorsSet = new Set<Entity>()
  descendantsSet = new Set<Entity>()

  properties: Array<Property> = []
  propertiesByName = new Map<string, Property>()
  declaredProperties: Array<Property> = []
  declaredPropertiesByName = new Map<string, Property>()

  items: Array<EntityItem> = []
  itemsByName = new Map<string, EntityItem>()
  declaredItems: Array<EntityItem> = []
  declaredItemsByName = new Map<string, EntityItem>()

  constructor(public name: string, public fullName: string) {}

  get hasAncestors() {
    return this.ancestors.length > 0
  }

  isAncestorOf(entity: Entity) {
    return this.descendantsSet.has(entity)
  }

  isOrIsAncestorOf(entity: Entity) {
    return entity === this || this.isAncestorOf(entity)
  }

  isDescendantOf(entity: Entity) {
    return this.ancestorsSet.has(entity)
  }

  isOrIsDescendantOf(entity: Entity) {
    return entity === this || this.isDescendantOf(entity)
  }
}

export type EntityItem = Property

export class Property {
  constructor(
    public name: string,
    public fullName: string,
    public declaringEntity: Entity,
    public type: Type,
    public requirement: PropertyRequirement,
    public computed: boolean
  ) {}
}

export type PropertyRequirement = "nonNull" | "nullable" | "nonNullAssertion"

export class Type {}

export class PrmitiveType extends Type {}

export class NumberType extends Type {}

export class StringType extends Type {}

export class BooleanType extends Type {}
