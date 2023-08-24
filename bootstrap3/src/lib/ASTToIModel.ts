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

function notNull<T>(val: T | null | undefined): T {
  if (val == null) {
    throw new Error("Unexpected null value")
  }
  return val
}

export class ASTToIModel {
  model = new IM.Model()
  extendsReferences: Array<ExtendsReference> = []
  entityAstsByEntity = new Map<IM.Entity, AST.Entity>()

  // The list of entities, arranged such that each Entity's ancestors
  // appear earlier in the list
  entities: Array<IM.Entity> = []

  constructor(public src: AST.ModelFile) {}

  run() {
    this.addModelFileItems()
    this.createEntityHierarchy()
    this.addEntitiesProperties()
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
    this.entityAstsByEntity.set(newEntity, src)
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

    // Assign the entities in order of ancestry
    for (const entity of this.model.entities) {
      if (!entity.hasAncestors) {
        this.entities.push(entity)
        this.entities.push(...entity.descendants)
      }
    }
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
      for (const ancestor of entity.ancestors) {
        entity.ancestorsSet.add(ancestor)
      }
      entity.descendants = this.getEntityInheritances(
        inheritancesByAncestor,
        entity
      ).map((i) => i.descendant)
      for (const descendant of entity.descendants) {
        entity.descendantsSet.add(descendant)
      }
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

  addEntitiesProperties() {
    for (const entity of this.entities) {
      const src = notNull(this.entityAstsByEntity.get(entity))
      this.addEntityProperties(src, entity)
    }
  }

  addEntityProperties(src: AST.Entity, entity: IM.Entity) {
    for (const item of src.items) {
      switch (item.type) {
        case "EntityProperty":
          this.addEntityProperty(item, entity)
          break
        case "EntityIndex":
          this.addEntityIndex(item, entity)
          break
        default:
          const unexpected: never = item
          throw new Error(`Unexpected item.type`)
      }
    }
  }

  addEntityProperty(src: AST.EntityProperty, entity: IM.Entity) {
    const fullName = `${entity.fullName}.${src.name}`
    const type = this.toPropertyType(src.propertyType)
    const requirement = this.toPropertyRequirement(src.requirement)
    const {computed} = this.toPropertyOptions(src.options)
    const property = new IM.Property(
      src.name,
      fullName,
      entity,
      type,
      requirement,
      computed
    )
    this.addEntityItem(property, entity)
  }

  addEntityItem(item: IM.EntityItem, entity: IM.Entity) {
    // Add to the declared items
    if (entity.declaredItemsByName.has(item.name)) {
      throw new Error(
        `"${item.name}" is defined multiple times in entity ${entity.fullName}`
      )
    }
    entity.declaredItems.push(item)
    entity.declaredItemsByName.set(item.name, item)

    if (item instanceof IM.Property) {
      entity.declaredProperties.push(item)
      entity.declaredPropertiesByName.set(item.name, item)
    }

    // Add to the inherited items
    for (const descendant of [entity, ...entity.descendants]) {
      this.addInheritedEntityItem(item, descendant)
    }
  }

  addInheritedEntityItem(item: IM.EntityItem, entity: IM.Entity) {
    const existing = entity.itemsByName.get(item.name)
    if (existing != null) {
      throw new Error(
        `"${item.fullName}" conflicts with inherited item "${existing.fullName}"`
      )
    }
    entity.items.push(item)
    entity.itemsByName.set(item.name, item)

    if (item instanceof IM.Property) {
      entity.properties.push(item)
      entity.propertiesByName.set(item.name, item)
    }
  }

  toPropertyType(src: AST.Type): IM.Type {
    switch (src.type) {
      case "PrimitiveType": {
        switch (src.typeName) {
          case "number":
            return new IM.NumberType()
          case "string":
            return new IM.StringType()
          case "boolean":
            return new IM.BooleanType()
          default:
            const unexpected: never = src.typeName
            throw new Error(`Unexpected Type.typeName`)
        }
        break
      }
      default:
        const unexpected: never = src.type
        throw new Error(`Unexpected Type.type`)
    }
  }

  toPropertyRequirement(
    src: AST.PropertyRequirement | null
  ): IM.PropertyRequirement {
    if (src == null) {
      return "nonNull"
    } else {
      switch (src) {
        case "nullable":
          return "nullable"
        case "nonNullAssertion":
          return "nonNullAssertion"
        default:
          const unexpected: never = src
          throw new Error(`Unexpected requirement`)
      }
    }
  }

  toPropertyOptions(src: Array<AST.PropertyOption> | null) {
    let computed = false
    let computedSpecified = false

    if (src != null) {
      for (const option of src) {
        switch (option) {
          case "computed":
            if (computedSpecified) {
              throw new Error(`"computed" is specified multiple times`)
            }
            computed = true
            computedSpecified = true
            break
          default:
            const unexpected: never = option
            throw new Error(`Unexpected option`)
        }
      }
    }

    return {computed}
  }

  addEntityIndex(src: AST.EntityIndex, entity: IM.Entity) {
    // FIXME - implement this
  }
}
