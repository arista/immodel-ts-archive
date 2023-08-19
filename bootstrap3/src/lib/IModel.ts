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

  constructor(public name: string, public fullName: string) {}
}
