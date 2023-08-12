// Abstract model declared by the model file

export class Model {
  topLevelEntities = new Array<Entity>
  topLevelDomains = new Array<Domain>
  namespaceItemsByName = new Map<string, ModelNamespaceItem>()

  entities = new Array<Entity>
  entitiesByFullName = new Map<string, Entity>
  domains = new Array<Domain>
}

export type ModelNamespaceItem = Domain | Entity

export class Domain {
  entities = new Array<Entity>
  domains = new Array<Domain>
  namespaceItemsByName = new Map<string, ModelNamespaceItem>()

  constructor(public name: string, public fullName: string) {
  }
}

export type DomainNamespaceItem = Domain | Entity

export class Entity {
  constructor(public name: string, public fullName: string) {
  }
}
