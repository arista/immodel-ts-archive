import * as AST from "./AST"
import * as IM from "./IModel"

interface ExtendsReference {
  entity: IM.Entity
  domain: IM.Domain
  entityExtends: AST.Name
}

interface Inheritance {
  ancestor: IM.Entity
  descendant: IM.Entity
  distance: number
}

export class ASTToIModel {
  model = new IM.Model()
  extendsReferences: Array<ExtendsReference> = []

  constructor(public src: AST.ModelFile) {}

  run() {
    this.addModelFileItems()
    this.createEntityHierarchy()
  }

  static run(src: AST.ModelFile): IM.Model {
    const instance = new ASTToIModel(src)
    instance.run()
    return instance.model
  }

  addModelFileItems() {
    for (const item of this.src.items) {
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
        const unexpected: never = src
        throw new Error(`Unexpected ModelFileItem.type`)
    }
  }

  addDomainItems(src: AST.Domain, domain: IM.Domain) {
    for (const item of src.items) {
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
        const unexpected: never = src
        throw new Error(`Unexpected DomainItem.type`)
    }
  }

  addDomainEntity(src: AST.Entity, domain: IM.Domain) {
    const fullName = this.toFullName(domain, src.name)
    const newEntity = new IM.Entity(src.name, fullName)
    this.addDomainNamespaceItem(newEntity, domain)
    domain.entities.push(newEntity)
    domain.entitiesByName.set(newEntity.name, newEntity)
    this.model.entities.push(newEntity)
    this.model.entitiesByFullName.set(newEntity.fullName, newEntity)
    this.addEntityExtendsReference(src, domain, newEntity)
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
    } else if (domain instanceof IM.TopLevelDomain) {
      return name
    } else {
      throw new Error(`Unexpected domain type`)
    }
  }

  addDomainNamespaceItem(item: IM.DomainNamespaceItem, domain: IM.Domain) {
    if (domain.namespaceItemsByName.has(item.name)) {
      if (domain instanceof IM.NamedDomain) {
        throw new Error(
          `"${item.name}" is defined multiple times in domain ${domain.fullName}`
        )
      } else if (domain instanceof IM.TopLevelDomain) {
        throw new Error(
          `Top-level item "${item.name}" is defined multiple times`
        )
      } else {
        throw new Error(`Unexpected domain type`)
      }
    }
    domain.namespaceItemsByName.set(item.name, item)
  }

  // If the entity declares an "extends", add it to the list of
  // references to be resolved later
  addEntityExtendsReference(
    src: AST.Entity,
    domain: IM.Domain,
    entity: IM.Entity
  ) {
    if (src.entityExtends != null) {
      this.extendsReferences.push({
        entity,
        domain,
        entityExtends: src.entityExtends,
      })
    }
  }

  createEntityHierarchy() {
    this.resolveExtendsReferences()
    this.checkForInheritanceCycles()

    const inheritances = this.createInheritances()
    this.assignInheritances(inheritances)
  }

  resolveExtendsReferences() {
    for (const ref of this.extendsReferences) {
      this.resolveExtendsReference(ref)
    }
  }

  resolveExtendsReference(ref: ExtendsReference) {
    const extendsEntity = this.resolveEntityName(ref.entityExtends, ref.domain)
    ref.entity.extendsEntity = extendsEntity
  }

  resolveEntityName(name: AST.Name, domain: IM.Domain): IM.Entity {
    switch (name.type) {
      case "UnqualifiedName": {
        // Search the domain of the referencing Entity
        const domainEntity = domain.entitiesByName.get(name.name)
        if (domainEntity != null) {
          return domainEntity
        }
        // Search the top-level domain
        const topLevelEntity = this.model.topLevelDomain.entitiesByName.get(
          name.name
        )
        if (topLevelEntity != null) {
          return topLevelEntity
        }
        throw new Error(`Entity ${name.name} not found`)
        break
      }
      case "QualifiedName": {
        const fullName = name.name.join(".")
        const fullNameEntity = this.model.entitiesByFullName.get(fullName)
        if (fullNameEntity != null) {
          return fullNameEntity
        }
        throw new Error(`Entity ${fullName} not found`)
        break
      }
      default:
        const unexpected: never = name
        throw new Error(`Unexpected Name.type`)
    }
  }

  checkForInheritanceCycles() {
    for (const entity of this.model.entities) {
      this.checkEntityForInheritanceCycles(entity)
    }
  }

  checkEntityForInheritanceCycles(entity: IM.Entity) {
    for (
      let ancestor = entity.extendsEntity;
      ancestor != null;
      ancestor = ancestor.extendsEntity
    ) {
      if (ancestor === entity) {
        throw new Error(
          `Entity ${entity.fullName} directly or indirectly inherits from itself`
        )
      }
    }
  }

  createInheritances(): Array<Inheritance> {
    const inheritances: Array<Inheritance> = []
    for (const entity of this.model.entities) {
      this.createEntityInheritances(inheritances, entity)
    }
    return inheritances
  }

  createEntityInheritances(
    inheritances: Array<Inheritance>,
    descendant: IM.Entity
  ) {
    let distance = 1
    for (
      let ancestor = descendant.extendsEntity;
      ancestor != null;
      ancestor = ancestor.extendsEntity, distance++
    ) {
      inheritances.push({ancestor, distance, descendant})
    }
  }

  assignInheritances(inheritances: Array<Inheritance>) {
    // Index the inheritances
    const inheritancesByAncestor =
      this.indexInheritancesByAncestor(inheritances)
    const inheritancesByDescendant =
      this.indexInheritancesByDescendant(inheritances)

    // Go through each entity and assign its ancestors and descendants
    for (const entity of this.model.entities) {
      entity.ancestors = this.getEntityInheritances(
        inheritancesByDescendant,
        entity
      ).map((i) => i.ancestor)
      entity.descendants = this.getEntityInheritances(
        inheritancesByAncestor,
        entity
      ).map((i) => i.descendant)
    }
  }

  indexInheritancesByAncestor(inheritances: Array<Inheritance>) {
    const ret = new Map<IM.Entity, Array<Inheritance>>()
    for (const inheritance of inheritances) {
      const arr = ret.get(inheritance.ancestor)
      if (arr != null) {
        arr.push(inheritance)
      } else {
        ret.set(inheritance.ancestor, [inheritance])
      }
    }
    return ret
  }

  indexInheritancesByDescendant(inheritances: Array<Inheritance>) {
    const ret = new Map<IM.Entity, Array<Inheritance>>()
    for (const inheritance of inheritances) {
      const arr = ret.get(inheritance.descendant)
      if (arr != null) {
        arr.push(inheritance)
      } else {
        ret.set(inheritance.descendant, [inheritance])
      }
    }
    return ret
  }

  sortInheritances(inheritances: Array<Inheritance>): Array<Inheritance> {
    // Sort by distance, then by ancestor/descendant names
    return inheritances.slice().sort((i1, i2) => {
      if (i1.distance !== i2.distance) {
        return i1.distance < i2.distance ? -1 : 1
      }
      if (i1.ancestor.fullName !== i2.ancestor.fullName) {
        return i1.ancestor.fullName < i2.ancestor.fullName ? -1 : 1
      }
      if (i1.descendant.fullName !== i2.descendant.fullName) {
        return i1.descendant.fullName < i2.descendant.fullName ? -1 : 1
      }
      return 0
    })
  }

  getEntityInheritances(
    inheritancesIndex: Map<IM.Entity, Array<Inheritance>>,
    entity: IM.Entity
  ): Array<Inheritance> {
    const inheritances = inheritancesIndex.get(entity)
    if (inheritances == null) {
      return []
    } else {
      return this.sortInheritances(inheritances)
    }
  }
}
