import * as AST from "./AST"
import * as IM from "./IModel"

export class ASTToIModel {
  model = new IM.Model()

  constructor(public src: AST.ModelFile) {}

  run() {
    this.addModelFileItems()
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
      this.addModelFileEntity(src)
      break
    case "Domain":
      this.addModelFileDomain(src)
      break
    default:
      const unexpected:never = src
      throw new Error(`Unexpected ModelFileItem.type`)
    }
  }

  addModelFileEntity(src: AST.Entity) {
    const newEntity = new IM.Entity(src.name, src.name)
    this.addModelNamespaceItem(newEntity)
    this.model.topLevelEntities.push(newEntity)
    this.model.entities.push(newEntity)
    this.model.entitiesByFullName.set(newEntity.fullName, newEntity)
  }

  addModelFileDomain(src: AST.Domain) {
    const newDomain = new IM.Domain(src.name, src.name)
    this.addModelNamespaceItem(newDomain)
    this.model.topLevelDomains.push(newDomain)
    this.model.domains.push(newDomain)
    // Recursively add the domain's items
    this.addDomainItems(src, newDomain)
  }

  addModelNamespaceItem(item: IM.ModelNamespaceItem) {
    if (this.model.namespaceItemsByName.has(item.name)) {
      throw new Error(`Top-level model item "${item.name}" is defined multiple times`)
    }
    this.model.namespaceItemsByName.set(item.name, item)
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
    const fullName = `${domain.fullName}.${src.name}`
    const newEntity = new IM.Entity(src.name, fullName)
    this.addDomainNamespaceItem(newEntity, domain)
    domain.entities.push(newEntity)
    this.model.entities.push(newEntity)
    this.model.entitiesByFullName.set(newEntity.fullName, newEntity)
  }

  addDomainDomain(src: AST.Domain, domain: IM.Domain) {
    const fullName = `${domain.fullName}.${src.name}`
    const newDomain = new IM.Domain(src.name, fullName)
    this.addDomainNamespaceItem(newDomain, domain)
    domain.domains.push(newDomain)
    this.model.domains.push(newDomain)
    // Recursively add the domain items
    this.addDomainItems(src, newDomain)
  }

  addDomainNamespaceItem(item: IM.DomainNamespaceItem, domain: IM.Domain) {
    if (domain.namespaceItemsByName.has(item.name)) {
      throw new Error(`Top-level model item "${item.name}" is defined multiple times in domain ${domain.fullName}`)
    }
    domain.namespaceItemsByName.set(item.name, item)
  }
}
