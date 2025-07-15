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
  entityDomainsByEntity = new Map<IM.Entity, IM.Domain>()

  // The list of entities, arranged such that each Entity's ancestors
  // appear earlier in the list
  entities: Array<IM.Entity> = []

  constructor(public src: AST.ModelFile) {}

  run() {
    this.addModelFileItems()
    this.createEntityHierarchy()
    this.addEntitiesProperties()
    this.addEntitiesIndexes()
    this.addEntitiesRelationships()
    this.deduplicateEntitiesIndexes()
    this.assignAllValueEntitiesSubindex()
    this.assignIndexesToProperties()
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
      case "Import":
        this.addImportDeclaration(src, this.model)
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
    const fullNameParts = this.toFullNameParts(domain, src.name)
    const newEntity = new IM.Entity(src.name, fullName, fullNameParts)
    this.entityAstsByEntity.set(newEntity, src)
    this.entityDomainsByEntity.set(newEntity, domain)
    this.addDomainNamespaceItem(newEntity, domain)
    domain.entities.push(newEntity)
    domain.entitiesByName.set(newEntity.name, newEntity)
    this.model.entities.push(newEntity)
    this.model.entitiesByFullName.set(newEntity.fullName, newEntity)
    this.addEntityExtendsReference(src, domain, newEntity)
  }

  addDomainDomain(src: AST.Domain, domain: IM.Domain) {
    const fullName = this.toFullName(domain, src.name)
    const fullNameParts = this.toFullNameParts(domain, src.name)
    const newDomain = new IM.NamedDomain(src.name, fullName, fullNameParts)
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

  toFullNameParts(domain: IM.Domain, name: string): Array<string> {
    if (domain instanceof IM.NamedDomain) {
      return [...domain.fullNameParts, name]
    } else if (domain instanceof IM.TopLevelDomain) {
      return [name]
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
      if (item.type === "EntityProperty") {
        this.addEntityProperty(item, entity)
      }
    }
  }

  addEntityProperty(src: AST.EntityProperty, entity: IM.Entity) {
    const fullName = `${entity.fullName}.${src.name}`
    const type = this.toPropertyType(src.propertyType)
    const requirement = this.toPropertyRequirement(src.requirement)
    const {mutable} = this.toPropertyPreOptions(src.preOptions)
    const {computed, auto} = this.toPropertyOptions(src.options)
    if (requirement === "nonNullAssertion" && !mutable) {
      throw new Error(
        `A property specified with "!" must also be "mut", for example: "mut {propertyName}!: {propertyType}"`
      )
    }
    if (auto === "auto-increment" && !type.isNumber) {
      throw new Error(
        `A property specified with "auto-increment" must be a numeric type`
      )
    }
    if ((auto === "auto-uuid" || auto === "auto-shortuuid") && !type.isString) {
      throw new Error(
        `A property specified with "auto-uuid" or "auto-shortuuid" must be a string`
      )
    }
    const property = new IM.Property(
      src.name,
      fullName,
      entity,
      type,
      mutable,
      requirement,
      computed,
      auto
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
    } else if (item instanceof IM.EntityIndex) {
      entity.declaredIndexes.push(item)
      entity.declaredIndexesByName.set(item.name, item)
    } else if (item instanceof IM.Relationship) {
      entity.declaredRelationships.push(item)
      entity.declaredRelationshipsByName.set(item.name, item)
    } else {
      throw new Error(`Unrecognized item type`)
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
    } else if (item instanceof IM.EntityIndex) {
      entity.indexes.push(item)
      entity.indexesByName.set(item.name, item)
    }
  }

  toPropertyType(src: AST.Type): IM.Type {
    switch (src.type) {
      case "PrimitiveType": {
        switch (src.typeName) {
          case "number":
            return new IM.PrimitiveType("number")
          case "string":
            return new IM.PrimitiveType("string")
          case "boolean":
            return new IM.PrimitiveType("boolean")
          case "Date":
            return new IM.PrimitiveType("Date")
        }
      }
      case "NamedType": {
        const name = src.typeName
        switch (name.type) {
          case "UnqualifiedName":
            return new IM.NamedType([name.name])
          case "QualifiedName":
            return new IM.NamedType(name.name)
        }
      }
      default:
        const unexpected: never = src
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

  toPropertyPreOptions(src: Array<AST.PropertyPreOption> | null) {
    let mutable = false
    let mutableSpecified = false

    if (src != null) {
      for (const option of src) {
        switch (option) {
          case "mut":
            if (mutableSpecified) {
              throw new Error(`"mut" is specified multiple times`)
            }
            mutable = true
            mutableSpecified = true
            break
          default:
            const unexpected: never = option
            throw new Error(`Unexpected option`)
        }
      }
    }

    return {mutable}
  }

  toPropertyOptions(src: Array<AST.PropertyOption> | null) {
    let computed = false
    let computedSpecified = false
    let auto: IM.AutoType | null = null
    let autoSpecified = false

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
          case "auto":
            if (autoSpecified) {
              throw new Error(
                `"auto" or "auto-xxx" is specified multiple times`
              )
            }
            auto = "auto"
            autoSpecified = true
            break
          case "auto-increment":
            if (autoSpecified) {
              throw new Error(
                `"auto" or "auto-xxx" is specified multiple times`
              )
            }
            auto = "auto-increment"
            autoSpecified = true
            break
          case "auto-uuid":
            if (autoSpecified) {
              throw new Error(
                `"auto" or "auto-xxx" is specified multiple times`
              )
            }
            auto = "auto-uuid"
            autoSpecified = true
            break
          case "auto-shortuuid":
            if (autoSpecified) {
              throw new Error(
                `"auto" or "auto-xxx" is specified multiple times`
              )
            }
            auto = "auto-shortuuid"
            autoSpecified = true
            break
          case "auto-date":
            if (autoSpecified) {
              throw new Error(
                `"auto" or "auto-xxx" is specified multiple times`
              )
            }
            auto = "auto-date"
            autoSpecified = true
            break
          default:
            const unexpected: never = option
            throw new Error(`Unexpected option`)
        }
      }
    }

    if (computedSpecified && autoSpecified) {
      throw new Error(`"auto" and "computed" may not both be specified`)
    }

    return {computed, auto}
  }

  addEntitiesIndexes() {
    for (const entity of this.entities) {
      const src = notNull(this.entityAstsByEntity.get(entity))
      this.addEntityIndexes(src, entity)
    }
  }

  addEntityIndexes(src: AST.Entity, entity: IM.Entity) {
    for (const item of src.items) {
      if (item.type === "EntityIndex") {
        this.addEntityIndex(item, entity)
      }
    }
  }

  addEntityIndex(src: AST.EntityIndex, entity: IM.Entity) {
    const index = this.createIndex(src)
    this.addIndexProperties(src, index, entity)
    this.addIndexFilter(src, index, entity)

    const fullName = `${entity.fullName}.${src.name}`
    const entityIndex = new IM.EntityIndex(src.name, fullName, index, entity)
    this.addIndexSubindexes(src, entityIndex, entity)
    this.addEntityItem(entityIndex, entity)
  }

  addIndexProperties(src: AST.EntityIndex, index: IM.Index, entity: IM.Entity) {
    if (index instanceof IM.MapIndex) {
      const propertyResolver = this.toPropertyResolver(entity)
      this.addMapIndexProperties(src, index, propertyResolver)
    } else if (index instanceof IM.SortIndex) {
      const propertyResolver = this.toPropertyResolver(entity)
      this.addSortIndexProperties(src, index, propertyResolver)
    } else {
      if (src.properties != null && src.properties.length > 0) {
        throw new Error(
          `Properties may only be specified for HashMap, SortedList, or BTree`
        )
      }
    }
  }

  toPropertyResolver(entity: IM.Entity): (name: string) => IM.Property {
    return (name: string) => this.findProperty(entity, name)
  }

  findProperty(entity: IM.Entity, name: string) {
    const property = entity.propertiesByName.get(name)
    if (property == null) {
      throw new Error(`Property "${name}" not found`)
    }
    return property
  }

  addIndexSubindexes(
    src: AST.EntityIndex,
    parentIndex: IM.NamedIndex,
    entity: IM.Entity
  ) {
    // Only non-unique KeyedIndexes can declare subindexes
    if (parentIndex.index instanceof IM.KeyedIndex) {
      if (parentIndex.index.unique) {
        if (src.subindexes != null && src.subindexes.length > 0) {
          throw new Error(
            `Subindexes may not be specified for an index with the "unique" option`
          )
        }
      } else {
        // If a non-unique KeyedIndex doesn't declare any subindexes,
        // then create a default one
        if (src.subindexes != null && src.subindexes.length > 0) {
          this.addKeyedIndexSubindexes(src.subindexes, parentIndex, entity)
        } else {
          this.addDefaultSubindex(parentIndex, entity)
        }
      }
    } else {
      if (src.subindexes != null && src.subindexes.length > 0) {
        throw new Error(
          `Subindexes may only be specified for HashMap, SortedList, or BTree`
        )
      }
    }
  }

  addMapIndexProperties(
    src: AST.EntityIndex,
    index: IM.MapIndex,
    propertyResolver: (name: string) => IM.Property
  ) {
    if (src.properties == null || src.properties.length === 0) {
      throw new Error(`A HashMap index must specify at least one property`)
    }
    for (const property of src.properties) {
      this.addMapIndexProperty(property, index, propertyResolver)
    }
  }

  addMapIndexProperty(
    src: AST.IndexProperty,
    index: IM.MapIndex,
    propertyResolver: (name: string) => IM.Property
  ) {
    const {includeNull} = this.getMapIndexPropertyOptions(src.options)
    const property = propertyResolver(src.name)
    const indexProperty = new IM.MapIndexProperty(property, includeNull)
    index.properties.push(indexProperty)
  }

  getMapIndexPropertyOptions(src: Array<AST.IndexPropertyOption> | null) {
    let includeNull = false
    let includeNullSpecified = false

    if (src != null) {
      for (const option of src) {
        switch (option) {
          case "include-null":
            if (includeNullSpecified) {
              throw new Error(
                `Either "include-null" or "exclude-null" may only be specified once`
              )
            }
            includeNull = true
            includeNullSpecified = true
            break
          case "exclude-null":
            if (includeNullSpecified) {
              throw new Error(
                `Either "include-null" or "exclude-null" may only be specified once`
              )
            }
            includeNull = false
            includeNullSpecified = true
            break
          case "asc":
            throw new Error(`"asc" may not be specified for a HashMap index`)
          case "desc":
            throw new Error(`"desc" may not be specified for a HashMap index`)
          case "null-first":
            throw new Error(
              `"null-first" may not be specified for a HashMap index`
            )
          case "null-last":
            throw new Error(
              `"null-last" may not be specified for a HashMap index`
            )
          default:
            const unexpected: never = option
            throw new Error(`Unexpected option ${option}`)
        }
      }
    }

    return {
      includeNull,
    }
  }

  addSortIndexProperties(
    src: AST.EntityIndex,
    index: IM.MapIndex,
    propertyResolver: (name: string) => IM.Property
  ) {
    if (src.properties == null || src.properties.length === 0) {
      throw new Error(
        `A SortedList or BTree index must specify at least one property`
      )
    }
    for (const property of src.properties) {
      this.addSortIndexProperty(property, index, propertyResolver)
    }
  }

  addSortIndexProperty(
    src: AST.IndexProperty,
    index: IM.MapIndex,
    propertyResolver: (name: string) => IM.Property
  ) {
    const {includeNull, sortDirection, nullSortOrder} =
      this.getSortIndexPropertyOptions(src.options)
    const property = propertyResolver(src.name)
    const indexProperty = new IM.SortIndexProperty(
      property,
      includeNull,
      nullSortOrder,
      sortDirection
    )
    index.properties.push(indexProperty)
  }

  getSortIndexPropertyOptions(src: Array<AST.IndexPropertyOption> | null) {
    let includeNull = false
    let includeNullSpecified = false
    let sortDirection: IM.SortDirection = "ascending"
    let sortDirectionSpecified = false
    let nullSortOrder: IM.NullSortOrder = "nullLast"
    let nullSortOrderSpecified = false

    if (src != null) {
      for (const option of src) {
        switch (option) {
          case "include-null":
            if (includeNullSpecified) {
              throw new Error(
                `Either "include-null" or "exclude-null" may only be specified once`
              )
            }
            includeNull = true
            includeNullSpecified = true
            break
          case "exclude-null":
            if (includeNullSpecified) {
              throw new Error(
                `Either "include-null" or "exclude-null" may only be specified once`
              )
            }
            includeNull = false
            includeNullSpecified = true
            break
          case "asc":
            if (sortDirectionSpecified) {
              throw new Error(
                `Either "asc" or "desc" may only be specified once`
              )
            }
            sortDirection = "ascending"
            sortDirectionSpecified = true
            break
          case "desc":
            if (sortDirectionSpecified) {
              throw new Error(
                `Either "asc" or "desc" may only be specified once`
              )
            }
            sortDirection = "descending"
            sortDirectionSpecified = true
            break
          case "null-first":
            if (nullSortOrderSpecified) {
              throw new Error(
                `Either "null-first" or "null-last" may only be specified once`
              )
            }
            nullSortOrder = "nullFirst"
            nullSortOrderSpecified = true
            break
          case "null-last":
            if (nullSortOrderSpecified) {
              throw new Error(
                `Either "null-first" or "null-last" may only be specified once`
              )
            }
            nullSortOrder = "nullLast"
            nullSortOrderSpecified = true
            break
          default:
            const unexpected: never = option
            throw new Error(`Unexpected option ${option}`)
        }
      }
    }

    if (nullSortOrderSpecified) {
      if (includeNullSpecified && !includeNull) {
        throw new Error(
          `"exclude-null" may not be specified if "null-first" or "null-last" is specified`
        )
      }
      includeNull = true
    }

    return {
      includeNull,
      sortDirection,
      nullSortOrder,
    }
  }

  addKeyedIndexSubindexes(
    src: Array<AST.EntityIndex>,
    parentIndex: IM.NamedIndex,
    entity: IM.Entity
  ) {
    const ix = parentIndex.index
    if (!(ix instanceof IM.KeyedIndex)) {
      throw new Error(`assertion failed - Index is not instanceof KeyedIndex`)
    }

    for (const subindex of src) {
      this.addKeyedIndexSubindex(subindex, parentIndex, entity)
    }

    // If no subindexes are marked as default, then just add one
    if (ix.subindexesByName.get("default") == null) {
      this.addDefaultSubindex(parentIndex, entity)
    }
  }

  addKeyedIndexSubindex(
    src: AST.EntityIndex,
    parentIndex: IM.NamedIndex,
    entity: IM.Entity
  ) {
    const ix = parentIndex.index
    if (!(ix instanceof IM.KeyedIndex)) {
      throw new Error(`assertion failed - Index is not instanceof KeyedIndex`)
    }
    if (ix.subindexesByName.has(src.name)) {
      throw new Error(`Subindex "${src.name}" defined multiple times`)
    }
    const index = this.createIndex(src)
    this.addIndexProperties(src, index, entity)
    this.addIndexFilter(src, index, entity)

    const fullName = `${parentIndex.fullName}.${src.name}`
    const isDefault = src.name === "default"
    const subindex = new IM.SubIndex(
      src.name,
      fullName,
      index,
      parentIndex,
      isDefault
    )
    this.addIndexSubindexes(src, subindex, entity)
    ix.subindexes.push(subindex)
    ix.subindexesByName.set(subindex.name, subindex)
  }

  addDefaultSubindex(parentIndex: IM.NamedIndex, entity: IM.Entity) {
    const ix = parentIndex.index
    if (!(ix instanceof IM.KeyedIndex)) {
      throw new Error(`assertion failed - Index is not instanceof KeyedIndex`)
    }

    // By default, create a HashSetIndex
    const index = new IM.HashSetIndex()
    const name = "default"
    const fullName = `${parentIndex.fullName}.${name}`
    const isDefault = true
    const subindex = new IM.SubIndex(
      name,
      fullName,
      index,
      parentIndex,
      isDefault
    )
    ix.subindexes.push(subindex)
    ix.subindexesByName.set(subindex.name, subindex)
  }

  getExistingSubindexThatCanActAsDefault(
    parentIndex: IM.NamedIndex
  ): IM.SubIndex | null {
    // See if there is an existing subindex that can serve as the
    // default index.  The only requirement is that it be able to
    // iterate over all of the entities in the parent index.  That
    // would eliminate any indexes with filters.
    const ix = parentIndex.index
    if (!(ix instanceof IM.KeyedIndex)) {
      return null
    }
    for (const subindex of ix.subindexes) {
      if (this.canSubindexActAsDefault(subindex)) {
        return subindex
      }
    }
    return null
  }

  canSubindexActAsDefault(subindex: IM.SubIndex): boolean {
    return subindex.index.filter == null
  }

  getIndexTypeOptions(src: AST.EntityIndex) {
    let unique = false
    let uniqueSpecified = false

    if (src.indexTypeOptions != null) {
      for (const option of src.indexTypeOptions) {
        switch (option) {
          case "unique":
            unique = true
            uniqueSpecified = true
            break
          default:
            const unexpected: never = option
            throw new Error(`Unexpected option`)
        }
      }
    }

    return {
      unique,
      uniqueSpecified,
    }
  }

  createIndex(src: AST.EntityIndex) {
    const {unique, uniqueSpecified} = this.getIndexTypeOptions(src)

    switch (src.indexType) {
      case "HashSet":
        if (uniqueSpecified) {
          throw new Error(`HashSet may not specify the "unique" option`)
        }
        return new IM.HashSetIndex()
        break
      case "ListSet":
        if (uniqueSpecified) {
          throw new Error(`ListSet may not specify the "unique" option`)
        }
        return new IM.ListSetIndex()
        break
      case "HashMap":
        return new IM.HashMapIndex(unique)
        break
      case "SortedList":
        return new IM.SortedListIndex(unique)
        break
      case "BTree":
        return new IM.BTreeIndex(unique)
        break
      default:
        const unexpected: never = src.indexType
        throw new Error(`Unexpected indexType`)
    }
  }

  addIndexFilter(src: AST.EntityIndex, index: IM.Index, entity: IM.Entity) {
    if (src.filter != null) {
      const filter = this.createIndexFilter(src.filter.exp, entity)
      if (src.filter.filterType === "unless") {
        index.filter = new IM.NotIndexFilter(filter)
      } else {
        index.filter = filter
      }
    }
  }

  createIndexFilter(
    src: AST.IndexFilterExpression,
    entity: IM.Entity
  ): IM.IndexFilter {
    switch (src.type) {
      case "AndIndexFilterExpression":
        return new IM.AndIndexFilter(
          src.exps.map((exp) => this.createIndexFilter(exp, entity))
        )
      case "OrIndexFilterExpression":
        return new IM.OrIndexFilter(
          src.exps.map((exp) => this.createIndexFilter(exp, entity))
        )
      case "NotIndexFilterExpression":
        return new IM.NotIndexFilter(this.createIndexFilter(src.exp, entity))
      case "PropertyIndexFilterExpression":
        const property = this.findProperty(entity, src.property)
        return new IM.PropertyIndexFilter(property)
    }
  }

  deduplicateEntitiesIndexes() {
    this.prepareImplSubindexes()

    for (const entity of this.entities) {
      this.deduplicateIndexes(entity.declaredIndexes)
    }
  }

  deduplicateIndexes(indexes: Array<IM.NamedIndex>) {
    for (const index of indexes) {
      // Search through all the other sibling indexes, excluding
      // those that have already been found to be duplicates, and
      // see if any of them are compatible
      for (const targetIndex of indexes) {
        if (
          targetIndex !== index &&
          targetIndex.aliasToSibling == null &&
          index.index.isCompatibleWith(targetIndex.index)
        ) {
          index.aliasToSibling = targetIndex
          this.mergeSiblingSubindexes(index, targetIndex, index)
        }
      }
    }

    // Now go through the indexes again, and deduplicate the
    // subindexes
    for (const index of indexes) {
      if (index.aliasToSibling == null) {
        const ix = index.index
        if (ix instanceof IM.KeyedIndex) {
          this.deduplicateIndexes(ix.implSubindexes)
        }
      }
    }
  }

  // Copy the subindex lists to the implSubindex lists, in preparation
  // for deduplicating and merging indexes
  prepareImplSubindexes() {
    for (const entity of this.entities) {
      for (const index of entity.declaredIndexes) {
        this.prepareIndexImplSubindexes(index)
      }
    }
  }

  prepareIndexImplSubindexes(index: IM.NamedIndex) {
    const ix = index.index
    if (ix instanceof IM.KeyedIndex) {
      ix.implSubindexes = []
      ix.implSubindexesByName = new Map()
      for (const si of ix.subindexes) {
        ix.implSubindexes.push(si)
        ix.implSubindexesByName.set(si.name, si)

        // Proceed recursively
        this.prepareIndexImplSubindexes(si)
      }
    }
  }

  // Recursively merges the subindexes of the given sibling into the target
  mergeSiblingSubindexes(
    parentIndex: IM.NamedIndex,
    target: IM.NamedIndex,
    sibling: IM.NamedIndex
  ) {
    const targetIndex = target.index
    const siblingIndex = sibling.index
    if (
      targetIndex instanceof IM.KeyedIndex &&
      siblingIndex instanceof IM.KeyedIndex
    ) {
      for (const si of siblingIndex.implSubindexes) {
        const existing = targetIndex.implSubindexesByName.get(si.name)

        if (existing == null) {
          // If the sibling has a subindex that the target doesn't
          // have, then add a new subindex
          const fullName = `${parentIndex.fullName}.${si.name}`
          const newSubindex = new IM.SubIndex(
            si.name,
            fullName,
            si.index,
            parentIndex,
            false
          )
          targetIndex.implSubindexes.push(newSubindex)
          targetIndex.implSubindexesByName.set(newSubindex.name, newSubindex)
        } else {
          // Merge recursively
          this.mergeSiblingSubindexes(target, existing, si)
        }
      }
    }
  }

  // Go through every non-unique keyed index and assign its
  // "allValueEntitiesSubindex" to a subindex that will contain all
  // entities: either an existing subindex with no filters,
  // or a new HashSet index
  assignAllValueEntitiesSubindex() {
    for (const entity of this.entities) {
      for (const index of entity.declaredIndexes) {
        this.assignAllValueEntitiesSubindexForIndex(index)
      }
    }
  }

  assignAllValueEntitiesSubindexForIndex(index: IM.NamedIndex) {
    const ix = index.index
    if (ix instanceof IM.KeyedIndex && !ix.unique) {
      const subindex = this.subindexThatCanActAsAllValueEntities(ix)
      if (subindex != null) {
        ix.allSubindex = subindex
      } else {
        const newIx = new IM.HashSetIndex()
        const name = this.generateSubindexName("all", ix.implSubindexesByName)
        const fullName = `${index.fullName}.${name}`
        const subindex = new IM.SubIndex(name, fullName, newIx, index, false)
        subindex.isInternalIndex = true
        ix.subindexes.push(subindex)
        ix.subindexesByName.set(subindex.name, subindex)
        ix.implSubindexes.push(subindex)
        ix.implSubindexesByName.set(subindex.name, subindex)
        ix.allSubindex = subindex
      }

      // Continue recursively
      for (const subindex of ix.implSubindexes) {
        this.assignAllValueEntitiesSubindexForIndex(subindex)
      }
    }
  }

  subindexThatCanActAsAllValueEntities(ix: IM.KeyedIndex) {
    for (const subindex of ix.implSubindexes) {
      if (subindex.index.filter == null) {
        return subindex
      }
    }
    return null
  }

  generateSubindexName(
    base: string,
    subindexesByName: Map<string, IM.SubIndex>
  ): string {
    for (let i = 0; true; i++) {
      const tryName = i === 0 ? base : `${base}${i}`
      if (!subindexesByName.has(tryName)) {
        return tryName
      }
    }
  }

  assignIndexesToProperties() {
    for (const entity of this.entities) {
      for (const index of entity.declaredIndexes) {
        // Don't bother with indexes that are going to be aliased away
        if (index.aliasToSibling == null) {
          this.assignIndexToProperties(index, index.index)
        }
      }
    }
  }

  assignIndexToProperties(entityIndex: IM.EntityIndex, index: IM.Index) {
    if (index instanceof IM.KeyedIndex) {
      for (const {property} of index.keyProperties) {
        this.assignIndexToProperty(entityIndex, property)
      }
      for (const subindex of index.subindexes) {
        this.assignIndexToProperties(entityIndex, subindex.index)
      }
    }
    if (index.filter != null) {
      this.assignIndexFilterToProperties(entityIndex, index.filter)
    }
  }

  assignIndexFilterToProperties(
    entityIndex: IM.EntityIndex,
    filter: IM.IndexFilter
  ) {
    if (filter instanceof IM.AndIndexFilter) {
      filter.expressions.forEach((e) =>
        this.assignIndexFilterToProperties(entityIndex, e)
      )
    } else if (filter instanceof IM.OrIndexFilter) {
      filter.expressions.forEach((e) =>
        this.assignIndexFilterToProperties(entityIndex, e)
      )
    } else if (filter instanceof IM.NotIndexFilter) {
      this.assignIndexFilterToProperties(entityIndex, filter.expression)
    } else if (filter instanceof IM.PropertyIndexFilter) {
      this.assignIndexToProperty(entityIndex, filter.property)
    }
  }

  assignIndexToProperty(entityIndex: IM.EntityIndex, property: IM.Property) {
    if (!property.indexesSet.has(entityIndex)) {
      property.indexesSet.add(entityIndex)
      property.indexes.push(entityIndex)
    }
  }

  addEntitiesRelationships() {
    for (const entity of this.entities) {
      const src = notNull(this.entityAstsByEntity.get(entity))
      this.addEntityRelationships(src, entity)
    }
  }

  addEntityRelationships(src: AST.Entity, entity: IM.Entity) {
    for (const item of src.items) {
      if (item.type === "EntityRelationship") {
        this.addEntityRelationship(item, entity)
      }
    }
  }

  addEntityRelationship(src: AST.EntityRelationship, entity: IM.Entity) {
    const domain = notNull(this.entityDomainsByEntity.get(entity))
    const fullName = `${entity.fullName}.${src.name}`
    const index = this.createRelationshipIndex(src, entity, domain)

    this.addEntityItem(index, index.declaringEntity)

    // Form the key mappings
    const conditions = src.conditions
    if (conditions == null) {
      throw new Error(`FIXME - for now, conditions cannot be implicit`)
    }
    const otherProperties = this.getRelationshipProperties(
      index.declaringEntity,
      conditions.otherKey
    )
    const ourProperties = this.getRelationshipProperties(
      entity,
      conditions.ourKey
    )
    if (otherProperties.length !== ourProperties.length) {
      throw new Error(
        `Relationship "whose" clause has different numbers of properties on both sides of the "=" sign`
      )
    }
    const relationshipKey: Array<IM.RelationshipKeyProperty> = []
    for (
      let i = 0;
      i < otherProperties.length && i < ourProperties.length;
      i++
    ) {
      const otherProperty = otherProperties[i]!
      const ourProperty = ourProperties[i]!
      relationshipKey.push(
        new IM.RelationshipKeyProperty(otherProperty, ourProperty)
      )
    }

    const relationshipType = src.relationshipType
    const optional = src.optional === true

    const relationshipCanBeOptional =
      relationshipType !== "has-many" && relationshipType !== "owns-many"

    if (optional && !relationshipCanBeOptional) {
      throw new Error(
        `A relationship can only be optional ("?") if it is a has-one, owns-one, or belongs-to relationship`
      )
    }

    const nullableOurKeyProperties = relationshipKey.filter(
      (p) => p.ourProperty.requirement === "nullable"
    )
    if (
      nullableOurKeyProperties.length > 0 &&
      !optional &&
      relationshipCanBeOptional
    ) {
      throw new Error(
        `A has-one, owns-one, or belongs-to relationship must be marked as optional if any of its key properties are optional nullable`
      )
    }

    const relationship = new IM.Relationship(
      src.name,
      fullName,
      entity,
      relationshipType,
      optional,
      index,
      relationshipKey
    )
    this.addEntityItem(relationship, entity)
  }

  getRelationshipProperties(
    entity: IM.Entity,
    relationshipKey: AST.RelationshipKey
  ): Array<IM.Property> {
    const propertyNames = this.getRelationshipPropertyNames(relationshipKey)
    return propertyNames.map((n) => this.findProperty(entity, n))
  }

  getRelationshipPropertyNames(
    relationshipKey: AST.RelationshipKey
  ): Array<string> {
    return relationshipKey.type === "SingleRelationshipKey"
      ? [relationshipKey.name]
      : relationshipKey.names
  }

  createRelationshipIndex(
    src: AST.EntityRelationship,
    entity: IM.Entity,
    domain: IM.Domain
  ): IM.EntityIndex {
    const unique = this.getRelationshipIndexUnique(src.relationshipType)
    const index = new IM.HashMapIndex(unique)

    const conditions = src.conditions
    if (conditions == null) {
      throw new Error(`FIXME - for now, conditions cannot be implicit`)
    }
    const ourPropertyNames = this.getRelationshipPropertyNames(
      conditions.ourKey
    )
    const otherPropertyNames = this.getRelationshipPropertyNames(
      conditions.otherKey
    )

    const otherEntity = this.resolveEntityName(conditions.otherEntity, domain)
    for (let i = 0; i < otherPropertyNames.length; i++) {
      const otherPropertyName = otherPropertyNames[i]!
      const otherProperty = this.findProperty(otherEntity, otherPropertyName)
      const ourPropertyName = ourPropertyNames[i]!
      const ourProperty = this.findProperty(entity, ourPropertyName)
      const includeNull =
        otherProperty.requirement == "nullable" &&
        ourProperty.requirement == "nullable"
      const indexProperty = new IM.MapIndexProperty(otherProperty, includeNull)
      index.properties.push(indexProperty)
    }

    const indexName = this.generateRelationshipIndexName(
      src,
      entity,
      otherEntity
    )
    const fullIndexName = `${otherEntity.fullName}.${indexName}`
    const namedIndex = new IM.EntityIndex(
      indexName,
      fullIndexName,
      index,
      otherEntity
    )

    // FIXME - add filters

    if (!unique) {
      if (src.subindexes != null && src.subindexes.length > 0) {
        this.addKeyedIndexSubindexes(src.subindexes, namedIndex, otherEntity)
      } else {
        this.addDefaultSubindex(namedIndex, otherEntity)
      }
    } else {
      if (src.subindexes != null && src.subindexes.length > 0) {
        throw new Error(
          `Subindexes may not be specified for a has-one, owns-one, or belongs-to relationship`
        )
      }
    }

    return namedIndex
  }

  generateRelationshipIndexName(
    src: AST.EntityRelationship,
    entity: IM.Entity,
    otherEntity: IM.Entity
  ) {
    // FIXME - come up with a better naming scheme
    const baseName = `by${entity.name}${src.name}Key`
    for (let ix = 0; true; ix++) {
      const name = ix === 0 ? baseName : `${baseName}${ix}`
      if (!otherEntity.itemsByName.has(name)) {
        return name
      }
    }
  }

  getRelationshipIndexUnique(src: AST.RelationshipType): boolean {
    switch (src) {
      case "has-many":
      case "owns-many":
        return false
      case "has-one":
      case "owns-one":
        return true
      case "belongs-to":
        return true
      default:
        const unexpected: never = src
        throw new Error(`Unexpected RelationshipType`)
    }
  }

  addImportDeclaration(src: AST.ImportDeclaration, model: IM.Model) {
    const decl = this.createImportDeclaration(src)
    this.model.importDeclarations.push(decl)
    for (const name of decl.imported.importedNames()) {
      if (this.model.importDeclarationsByName.has(name)) {
        throw new Error(`Multiple import statements import name "${name}"`)
      }
      this.model.importDeclarationsByName.set(name, decl)
    }
  }

  createImportDeclaration(src: AST.ImportDeclaration) {
    return new IM.ImportDeclaration(
      this.createImported(src.imported),
      src.moduleName
    )
  }

  createImported(src: AST.Imported): IM.Imported {
    switch (src.type) {
      case "DefaultImported":
        return this.createDefaultImported(src)
      case "AllImported":
        return this.createAllImported(src)
      case "NamedImporteds":
        return this.createNamedImporteds(src)
    }
  }

  createDefaultImported(src: AST.DefaultImported): IM.Imported {
    return new IM.DefaultImported(src.name)
  }

  createAllImported(src: AST.AllImported): IM.Imported {
    return new IM.AllImported(src.alias)
  }

  createNamedImporteds(src: AST.NamedImporteds): IM.Imported {
    return new IM.NamedImporteds(
      src.importeds.map((i) => this.createNamedImported(i))
    )
  }

  createNamedImported(src: AST.NamedImported) {
    return new IM.NamedImported(src.name, src.alias)
  }
}
