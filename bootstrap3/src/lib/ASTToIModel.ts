import * as AST from "./AST"
import * as IM from "./IModel"

interface ExtendsReference {
  entity: IM.Entity
  entityExtends: AST.Name
}

export class ASTToIModel {
  model = new IM.Model()
  extendsReferences: Array<ExtendsReference> = []

  constructor(public src: AST.ModelFile) {}

  run() {
    this.addModelFileItems()
    this.resolveEntityHierarchy()
  }

  static run(src: AST.ModelFile): IM.Model {
    const instance = new ASTToIModel(src)
    instance.run()
    return instance.model
  }

  addModelFileItems() {
    for(const item of this.src.items) {
      this.addModelFileItem(item)
    }
  }

  addModelFileItem(src: AST.ModelFileItem) {
    switch (src.type) {
    case "Entity":
      this.addDomainEntity(src, this.model.topLevelDomain)
      break
    case "Domain":
      this.addDomainDomain(src, this.model.topLevelDomain)
      break
    default:
      const unexpected:never = src
      throw new Error(`Unexpected ModelFileItem.type`)
    }
  }

  addDomainItems(src: AST.Domain, domain: IM.Domain) {
    for(const item of src.items) {
      this.addDomainItem(item, domain)
    }
  }

  addDomainItem(src: AST.DomainItem, domain: IM.Domain) {
    switch (src.type) {
    case "Entity":
      this.addDomainEntity(src, domain)
      break
    case "Domain":
      this.addDomainDomain(src, domain)
      break
    default:
      const unexpected:never = src
      throw new Error(`Unexpected DomainItem.type`)
    }
  }

  addDomainEntity(src: AST.Entity, domain: IM.Domain) {
    const fullName = this.toFullName(domain, src.name)
    const newEntity = new IM.Entity(src.name, fullName)
    this.addDomainNamespaceItem(newEntity, domain)
    domain.entities.push(newEntity)
    this.model.entities.push(newEntity)
    this.model.entitiesByFullName.set(newEntity.fullName, newEntity)
    this.addEntityExtendsReference(src, newEntity)
  }

  addDomainDomain(src: AST.Domain, domain: IM.Domain) {
    const fullName = this.toFullName(domain, src.name)
    const newDomain = new IM.NamedDomain(src.name, fullName)
    this.addDomainNamespaceItem(newDomain, domain)
    domain.domains.push(newDomain)
    this.model.domains.push(newDomain)
    // Recursively add the domain items
    this.addDomainItems(src, newDomain)
  }

  toFullName(domain: IM.Domain, name: string) {
    if (domain instanceof IM.NamedDomain) {
      return `${domain.fullName}.${name}`
    }
    else if (domain instanceof IM.TopLevelDomain) {
      return name
    }
    else {
      throw new Error(`Unexpected domain type`)
    }
  }

  addDomainNamespaceItem(item: IM.DomainNamespaceItem, domain: IM.Domain) {
    if (domain.namespaceItemsByName.has(item.name)) {
      if (domain instanceof IM.NamedDomain) {
        throw new Error(`"${item.name}" is defined multiple times in domain ${domain.fullName}`)
      }
      else if (domain instanceof IM.TopLevelDomain) {
        throw new Error(`Top-level item "${item.name}" is defined multiple times`)
      }
      else {
        throw new Error(`Unexpected domain type`)
      }
    }
    domain.namespaceItemsByName.set(item.name, item)
  }

  // If the entity declares an "extends", add it to the list of
  // references to be resolved later
  addEntityExtendsReference(src: AST.Entity, entity: IM.Entity) {
    if (src.entityExtends != null) {
      this.extendsReferences.push({entity, entityExtends: src.entityExtends})
    }
  }

  resolveEntityHierarchy() {
    // FIXME - implement this
  }
}
