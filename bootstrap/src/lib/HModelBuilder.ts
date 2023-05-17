import {AST, HM} from "./internal"

export class HModelBuilder {
  model: HM.Model

  constructor(src: AST.ModelFile) {
    this.model = new HM.Model(src)
  }

  static build(src: AST.ModelFile) {
    return new HModelBuilder(src).build()
  }

  build() {
    this.createEntities()
    this.createDeclaredProperties()
    this.assignExtendsEntity()
    this.detectExtendsCycles()
    this.assignAssignableTo()
    this.assignAssignableFrom()
    this.createPropertyMembers()
    this.createRelationships()
    this.createDeclaredIndexes()

    // Set up the inherited indexes, so they can be found when
    // assigning indexes to relationships in the next step
    this.createIndexClassMembers()

    this.assignIndexesToRelationships()
    this.assignDependentIndexesToProperties()

    // FIXME - create members from declaredMembers

    return this.model
  }

  createEntities() {
    for (const item of this.model.src.items) {
      if (item.type === "Entity") {
        this.createEntity(item, this.model.topLevelDomain)
      } else if (item.type === "Domain") {
        this.createDomain(item, this.model.topLevelDomain)
      } else if (item.type === "Import") {
        // FIXME - implement this
      }
    }
  }

  createDomain(src: AST.Domain, domain: HM.Domain) {
    const simpleName = src.name
    const fullName = domain.toFullName(simpleName)
    if (
      domain.entitiesBySimpleName.has(simpleName) ||
      domain.domainsBySimpleName.has(simpleName)
    ) {
      throw new Error(
        `Domain "${fullName}" conflicts with another item of the same name`
      )
    }
    const newDomain = new HM.NamedDomain(fullName, simpleName)
    domain.domainsBySimpleName.set(simpleName, newDomain)
    domain.domains.push(newDomain)
    this.model.allDomainsByFullName.set(fullName, newDomain)
    this.model.allDomains.push(newDomain)

    for (const item of src.items) {
      if (item.type === "Entity") {
        this.createEntity(item, newDomain)
      } else if (item.type === "Domain") {
        this.createDomain(item, newDomain)
      }
    }
  }

  createEntity(src: AST.Entity, domain: HM.Domain) {
    const simpleName = src.name
    const fullName = domain.toFullName(simpleName)
    if (
      domain.entitiesBySimpleName.has(simpleName) ||
      domain.domainsBySimpleName.has(simpleName)
    ) {
      throw new Error(
        `Entity "${fullName}" conflicts with another item of the same name`
      )
    }
    const entity = new HM.Entity(src, {domain, fullName, simpleName})
    domain.entitiesBySimpleName.set(simpleName, entity)
    domain.entities.push(entity)
    this.model.allEntitiesByFullName.set(fullName, entity)
    this.model.allEntities.push(entity)
  }

  createDeclaredProperties() {
    for (const entity of this.model.allEntities) {
      this.createEntityDeclaredProperties(entity)
    }
  }

  createEntityDeclaredProperties(entity: HM.Entity) {
    for (const item of entity.src.items) {
      if (item.type === "EntityProperty") {
        this.createEntityDeclaredProperty(entity, item)
      }
    }
  }

  createEntityDeclaredProperty(entity: HM.Entity, src: AST.EntityProperty) {
    const name = src.name
    if (entity.declaredMembersByName.has(name)) {
      throw new Error(
        `Property "${name}" collides with another member of the same name in entity "${entity.fullName}"`
      )
    }
    const type = this.createType(src.propertyType)
    const requirement = src.requirement
    const property = new HM.Property(src, name, type, requirement)
    const declaredMember = new HM.PropertyDeclaredMember(property, entity)
    entity.declaredPropertyMembers.push(declaredMember)
    entity.declaredPropertyMembersByName.set(name, declaredMember)
    entity.declaredMembers.push(declaredMember)
    entity.declaredMembersByName.set(name, declaredMember)
  }

  createType(src: AST.Type): HM.Type {
    switch (src.type) {
      case "PrimitiveType":
        return this.createPrimitiveType(src)
      case "ImportedType":
        return this.createImportedType(src)
    }
  }

  createPrimitiveType(src: AST.PrimitiveType) {
    return new HM.PrimitiveType(src.typeName)
  }

  createImportedType(src: AST.ImportedType) {
    return new HM.ImportedType(src.name)
  }

  assignExtendsEntity() {
    for (const entity of this.model.allEntities) {
      if (entity.src.extendsEntity != null) {
        const extendsEntityDecl = entity.src.extendsEntity
        const extendsEntity = this.resolveEntityName(extendsEntityDecl, entity)
        if (extendsEntity == null) {
          throw new Error(
            `Entity "${entity.fullName}" declares that it extends non-existent entity "${extendsEntityDecl}"`
          )
        }
        entity.extendsEntity = extendsEntity
      } else {
        entity.extendsEntity = null
      }
    }
  }

  detectExtendsCycles() {
    for (const entity of this.model.allEntities) {
      this.detectEntityExtendsCycle(entity)
    }
  }

  detectEntityExtendsCycle(entity: HM.Entity) {
    for (let e = entity.extendsEntity; e != null; e = e.extendsEntity) {
      if (e === entity) {
        throw new Error(
          `Entity "${entity.fullName}" directly or indirectly extends itself`
        )
      }
    }
  }

  assignAssignableTo() {
    for (const entity of this.model.allEntities) {
      this.assignEntityAssignableTo(entity)
    }
  }

  assignEntityAssignableTo(entity: HM.Entity) {
    for (let e: HM.Entity | null = entity; e != null; e = e.extendsEntity) {
      entity.assignableTo.push(e)
    }
  }

  assignAssignableFrom() {
    for (const entity of this.model.allEntities) {
      this.assignEntityAssignableFrom(entity)
    }
  }

  assignEntityAssignableFrom(entity: HM.Entity) {
    for (const e of entity.assignableTo) {
      e.assignableFrom.push(entity)
    }
  }

  createPropertyMembers() {
    for (const entity of this.model.allEntities) {
      this.createEntityPropertyMembers(entity)
    }
  }

  createEntityPropertyMembers(entity: HM.Entity) {
    for (let e: HM.Entity | null = entity; e != null; e = e.extendsEntity) {
      this.createEntityPropertyMembersFrom(entity, e)
    }
  }

  createEntityPropertyMembersFrom(dest: HM.Entity, src: HM.Entity) {
    for (const dm of src.declaredPropertyMembers) {
      if (dest.membersByName.has(dm.name)) {
        throw new Error(
          `Entity member ${dest.fullName}.${dm.name} conflicts with a member of the same name in inherited Entity ${src.fullName}`
        )
      }
      const member = new HM.PropertyMember(dm, dest)
      dest.propertyMembers.push(member)
      dest.propertyMembersByName.set(member.name, member)
      dest.members.push(member)
      dest.membersByName.set(member.name, member)
    }
  }

  createRelationships() {
    for (const entity of this.model.allEntities) {
      this.createEntityRelationships(entity)
    }
    for (const entity of this.model.allEntities) {
      this.createEntityRelationshipMembers(entity)
    }
  }

  createEntityRelationships(entity: HM.Entity) {
    for (const item of entity.src.items) {
      if (item.type === "EntityRelationship") {
        this.createEntityRelationship(entity, item)
      }
    }
  }

  createEntityRelationshipMembers(entity: HM.Entity) {
    for (let e: HM.Entity | null = entity; e != null; e = e.extendsEntity) {
      this.createEntityRelationshipMembersFrom(entity, e)
    }
  }

  createEntityRelationshipMembersFrom(dest: HM.Entity, src: HM.Entity) {
    for (const dm of src.declaredRelationshipMembers) {
      if (dest.membersByName.has(dm.name)) {
        throw new Error(
          `Entity member ${dest.fullName}.${dm.name} conflicts with a member of the same name in inherited Entity ${src.fullName}`
        )
      }
      const member = new HM.RelationshipMember(dm, dest)
      dest.relationshipMembers.push(member)
      dest.relationshipMembersByName.set(member.name, member)
      dest.members.push(member)
      dest.membersByName.set(member.name, member)
    }
  }

  createEntityRelationship(
    entity: HM.Entity,
    relationship: AST.EntityRelationship
  ) {
    const {name, relationshipType, optional} = relationship
    const otherEntity = this.resolveEntityName(relationship.otherEntity, entity)
    if (otherEntity == null) {
      throw new Error(
        `Relationship "${entity.fullName}.${name}" references Entity "${relationship.otherEntity}" which is not found`
      )
    }
    const otherKey = otherEntity.propertyMembersByName.get(relationship.otherKey)
    if (otherKey == null) {
      throw new Error(
        `Relationship "${entity.fullName}.${name}" references property "${otherEntity.fullName}.${relationship.otherKey}" which is not found`
      )
    }
    const ourKey = entity.propertyMembersByName.get(relationship.ourKey)
    if (ourKey == null) {
      throw new Error(
        `Relationship "${entity.fullName}.${name}" references property "${entity.fullName}.${relationship.ourKey}" which is not found`
      )
    }

    // Make sure the properties are the same type
    if (otherKey.property.property.type !== ourKey.property.property.type) {
      ;`Relationship "${entity.fullName}.${name}" tries to associate properties of different types`
    }

    // Only has-many may define secondary indexes
    if (
      relationship.secondaryIndexes.length > 0 &&
      relationshipType !== "has-many"
    ) {
      throw new Error(
        `Relationship "${entity.fullName}.${name}" may not define secondary indexes because it is not a "has-many" relationship`
      )
    }

    // Handle the secondary indexes
    const secondaryIndexes = this.createSecondaryIndexes(
      relationship.secondaryIndexes,
      otherEntity,
      `has-many relationship`,
      `${entity.fullName}.${name}`
    )

    const r = new HM.Relationship(relationship, {
      name,
      relationshipType,
      optional,
      otherEntity,
      otherKey,
      ourKey,
      secondaryIndexes,
    })
    const declaredMember = new HM.RelationshipDeclaredMember(r, entity)
    entity.declaredRelationshipMembers.push(declaredMember)
    entity.declaredRelationshipMembersByName.set(name, declaredMember)
    entity.declaredMembers.push(declaredMember)
    entity.declaredMembersByName.set(name, declaredMember)
  }

  resolveEntityName(name: string, relativeTo: HM.Entity): HM.Entity | null {
    // Check the same package first
    const domainEntity = relativeTo.domain.entitiesBySimpleName.get(name)
    if (domainEntity != null) {
      return domainEntity
    }

    // Check the top level
    const topLevelEntity =
      this.model.topLevelDomain.entitiesBySimpleName.get(name)
    if (topLevelEntity != null) {
      return topLevelEntity
    }

    // Search for the full name
    const fullyQualifiedEntity = this.model.allEntitiesByFullName.get(name)
    if (fullyQualifiedEntity != null) {
      return fullyQualifiedEntity
    }

    return null
  }

  createDeclaredIndexes() {
    for (const entity of this.model.allEntities) {
      this.createEntityDeclaredIndexes(entity)
    }
  }

  createIndexClassMembers() {
    for (const entity of this.model.allEntities) {
      this.createEntityIndexClassMembers(entity)
    }
  }

  createEntityIndexClassMembers(entity: HM.Entity) {
    for (let e: HM.Entity | null = entity; e != null; e = e.extendsEntity) {
      for (const dm of e.declaredIndexClassMembers) {
        const existing = entity.indexClassMembersByName.get(dm.name)
        if (existing != null) {
          throw new Error(
            `Index "${e.fullName}.${dm.name}" conflicts with index of the same name "${existing.entity.fullName}.${existing.name}"`
          )
        }
        const m = new HM.IndexClassMember(dm, entity)
        entity.indexClassMembers.push(m)
        entity.indexClassMembersByName.set(m.name, m)
      }
    }
  }

  createEntityDeclaredIndexes(entity: HM.Entity) {
    for (const item of entity.src.items) {
      if (item.type === "EntityIndex") {
        this.createEntityDeclaredIndex(entity, item)
      }
    }
  }

  createEntityDeclaredIndex(entity: HM.Entity, src: AST.EntityIndex) {
    const name = src.index.name
    if (entity.declaredMembersByName.has(name)) {
      throw new Error(
        `Index "${name}" collides with another member of the same name in entity "${entity.fullName}"`
      )
    }
    const index = this.createIndex(
      entity,
      "Index",
      src.index.name,
      `${entity.fullName}.${src.index.name}`,
      src.index
    )
    const declaredMember = new HM.IndexDeclaredClassMember(index, entity)
    entity.declaredIndexClassMembers.push(declaredMember)
    entity.declaredIndexClassMembersByName.set(name, declaredMember)
    entity.declaredClassMembers.push(declaredMember)
    entity.declaredClassMembersByName.set(name, declaredMember)
  }

  createIndex(
    entity: HM.Entity,
    srcName: string,
    name: string,
    fullName: string,
    src: AST.NamedIndexDefinition
  ): HM.Index {
    switch (src.index.type) {
      case "MappedIndexDefinition":
        return this.createMappedIndex(
          entity,
          srcName,
          name,
          fullName,
          src.index
        )
      case "SortedIndexDefinition":
        return this.createSortedIndex(
          entity,
          srcName,
          name,
          fullName,
          src.index
        )
    }
  }

  createMappedIndex(
    entity: HM.Entity,
    srcName: string,
    name: string,
    fullName: string,
    src: AST.MappedIndexDefinition
  ): HM.MappedIndex {
    const property = entity.propertyMembersByName.get(src.property)
    if (property == null) {
      throw new Error(
        `${srcName} "${fullName}" references non-existent property "${src.property}"`
      )
    }
    // FIXME - check the indexability of the property

    let sortKeys: HM.SortKeys | null = null
    for (const option of src.options) {
      switch (option) {
        case "sort-keys":
        case "sort-keys-asc":
          if (sortKeys === "SortKeysDesc") {
            throw new Error(
              `Cannot specify sort-keys to be both ascending and descending`
            )
          }
          sortKeys = "SortKeysAsc"
          break
        case "sort-keys-desc":
          if (sortKeys === "SortKeysAsc") {
            throw new Error(
              `Cannot specify sort-keys to be both ascending and descending`
            )
          }
          sortKeys = "SortKeysDesc"
          break
      }
    }

    if (this.hasUniqueOption(src.options)) {
      return this.createUniqueMappedIndex(
        entity,
        srcName,
        name,
        fullName,
        property,
        sortKeys || "SortKeysNone",
        src
      )
    } else {
      return this.createManyMappedIndex(
        entity,
        srcName,
        name,
        fullName,
        property,
        sortKeys || "SortKeysNone",
        src
      )
    }
  }

  hasUniqueOption(options: Array<AST.MappedIndexOption>) {
    for (const option of options) {
      if (option === "uniq") {
        return true
      }
    }
    return false
  }

  createUniqueMappedIndex(
    entity: HM.Entity,
    srcName: string,
    name: string,
    fullName: string,
    property: HM.PropertyMember,
    sortKeys: HM.SortKeys,
    src: AST.MappedIndexDefinition
  ): HM.MappedIndex {
    if (src.secondaryIndexes.length > 0) {
      throw new Error(
        `${srcName} "${fullName}" may not define secondary indexes since it is marked as "uniq"`
      )
    }
    return new HM.UniqueMappedIndex({
      name,
      property,
      sortKeys,
    })
  }

  createManyMappedIndex(
    entity: HM.Entity,
    srcName: string,
    name: string,
    fullName: string,
    property: HM.PropertyMember,
    sortKeys: HM.SortKeys,
    src: AST.MappedIndexDefinition
  ): HM.MappedIndex {
    const secondaryIndexes = this.createSecondaryIndexes(
      src.secondaryIndexes,
      entity,
      srcName,
      fullName
    )

    return new HM.ManyMappedIndex({
      name,
      property,
      sortKeys,
      secondaryIndexes,
    })
  }

  createSecondaryIndexes(
    src: Array<AST.NamedIndexDefinition>,
    entity: HM.Entity,
    srcName: string,
    fullName: string
  ) {
    const secondaryIndexes = new HM.SecondaryIndexes()

    for (const si of src) {
      if (secondaryIndexes.indexesByName.has(si.name)) {
        throw new Error(
          `${srcName} "${fullName}" defines multiple secondary indexes with name "${si.name}"`
        )
      }
      const siFullName = `${fullName}.${si.name}`
      const secondaryIndex = this.createIndex(
        entity,
        srcName,
        si.name,
        siFullName,
        si
      )
      this.addToSecondaryIndexes(secondaryIndexes, secondaryIndex)
    }

    return secondaryIndexes
  }

  addToSecondaryIndexes(
    secondaryIndexes: HM.SecondaryIndexes,
    secondaryIndex: HM.Index
  ) {
    secondaryIndexes.indexes.push(secondaryIndex)
    secondaryIndexes.indexesByName.set(secondaryIndex.name, secondaryIndex)
  }

  createSortedIndex(
    entity: HM.Entity,
    srcName: string,
    name: string,
    fullName: string,
    src: AST.SortedIndexDefinition
  ): HM.SortedIndex {
    const properties: Array<HM.SortedIndexProperty> = []
    for (const p of src.properties) {
      const property = entity.propertyMembersByName.get(p.property)
      if (property == null) {
        throw new Error(
          `${srcName} "${fullName}" references non-existent property "${p.property}"`
        )
      }
      // FIXME - check the indexability of the property
      let direction: HM.SortDirection | null = null
      let nullPolicy: HM.NullPolicy | null = null
      for (const option of p.options) {
        if (option === "asc") {
          if (direction === "desc") {
            throw new Error(
              `Property "${p.property}" of ${srcName} "${fullName}" may not specify both "asc" and "desc"`
            )
          }
          direction = "asc"
        } else if (option === "desc") {
          if (direction === "asc") {
            throw new Error(
              `Property "${p.property}" of ${srcName} "${fullName}" may not specify both "asc" and "desc"`
            )
          }
          direction = "desc"
        } else if (option === "null-first") {
          nullPolicy = "NullFirst"
        } else if (option === "null-last") {
          nullPolicy = "NullLast"
        }
      }
      const sprop = new HM.SortedIndexProperty({
        property,
        sortDirection: direction || "asc",
        nullPolicy: nullPolicy || "IgnoreNull",
      })
      properties.push(sprop)
    }
    return new HM.SortedIndex({
      name,
      properties,
    })
  }

  assignIndexesToRelationships() {
    for (const entity of this.model.allEntities) {
      this.assignIndexesToEntityRelationships(entity)
    }
  }

  assignIndexesToEntityRelationships(entity: HM.Entity) {
    for (const relationship of entity.declaredRelationshipMembers) {
      this.assignIndexToRelationship(relationship, entity)
    }
  }

  assignIndexToRelationship(
    relationship: HM.RelationshipDeclaredMember,
    entity: HM.Entity
  ) {
    const r = relationship.relationship

    // The overall strategy is to first find an existing index that
    // could work.  For belongs-to and has-one this is simpler: just
    // see if there's a UniqueMapped index on the otherEntity whose
    // property matches the otherKey.  If there is, then great.
    // Otherwise, make a new one that matches.
    //
    // For has-many it's a little more complicated.  First see if
    // there's an existing ManyMapped index on the otherEntity whose
    // property matches the otherKey.  If so, then recursively check
    // all the relationship's secondary indexes, making sure that
    // either the name isn't already taken, or if it is, that it
    // refers to an index that matches.
    //
    // If any of that doesn't pass, then create a new ManyIndex to
    // handle the relationship.  But if it does pass, then use that
    // ManyIndex.  But first, go through all the secondary indexes
    // again, this time creating any that were not found in the first
    // "matching" pass.

    // Search the indexes on the other entity
    const otherEntity = r.otherEntity
    const match = this.findMatchingIndex(otherEntity, r)
    if (match != null) {
      const matchIx = match.index.index
      if (matchIx instanceof HM.ManyMappedIndex) {
        this.addMissingSecondaryIndexesFromRelationship(
          r.secondaryIndexes,
          matchIx.secondaryIndexes
        )
      }
      r.index = match
    } else {
      const newIndex = this.createIndexForRelationship(entity, otherEntity, r)
      const indexMember = this.addCreatedIndex(otherEntity, newIndex)
      r.index = indexMember
    }
  }

  findMatchingIndex(
    otherEntity: HM.Entity,
    relationship: HM.Relationship
  ): HM.IndexClassMember | null {
    for (const im of otherEntity.indexClassMembers) {
      if (this.canIndexMatchRelationship(im.index.index, relationship)) {
        return im
      }
    }
    return null
  }

  canIndexMatchRelationship(
    index: HM.Index,
    relationship: HM.Relationship
  ): boolean {
    if (index instanceof HM.MappedIndex) {
      // Must match the property
      if (relationship.otherKey !== index.property) {
        return false
      }
      switch (relationship.relationshipType) {
        case "has-one":
        case "belongs-to": {
          // has-one and belongs-to must use a UniqueMappedIndex
          if (index instanceof HM.UniqueMappedIndex) {
            return true
          } else {
            return false
          }
          break
        }
        case "has-many": {
          // has-one and belongs-to must use a ManyMappedIndex
          if (index instanceof HM.ManyMappedIndex) {
            if (
              !this.canSecondaryIndexesMatch(
                relationship.secondaryIndexes,
                index.secondaryIndexes
              )
            ) {
              return false
            }
            return true
          } else {
            return false
          }
          break
        }
        default:
          const unhandled: never = relationship.relationshipType
          throw new Error(`Unhandled value ${unhandled}`)
      }
    }
    // Must be a MappedIndex
    else {
      return false
    }
  }

  canSecondaryIndexesMatch(
    src: HM.SecondaryIndexes,
    dest: HM.SecondaryIndexes
  ) {
    for (const si of src.indexes) {
      const destsi = dest.indexesByName.get(si.name)
      if (destsi != null && !this.canSecondaryIndexMatch(si, destsi)) {
        return false
      }
    }
    return true
  }

  canSecondaryIndexMatch(src: HM.Index, dest: HM.Index) {
    if (src instanceof HM.UniqueMappedIndex) {
      if (!(dest instanceof HM.UniqueMappedIndex)) {
        return false
      }
      if (src.property !== dest.property) {
        return false
      }
      if (src.sortKeys !== dest.sortKeys && src.sortKeys !== "SortKeysNone") {
        return false
      }
      return true
    } else if (src instanceof HM.SortedIndex) {
      if (!(dest instanceof HM.SortedIndex)) {
        return false
      }

      // The list of sorted properties must match
      if (src.properties.length !== dest.properties.length) {
        return false
      }
      for (
        let i = 0;
        i < src.properties.length && i < dest.properties.length;
        i++
      ) {
        const srcProp = src.properties[i]
        const destProp = dest.properties[i]
        if (
          srcProp.property !== destProp.property ||
          srcProp.sortDirection !== destProp.sortDirection ||
          srcProp.nullPolicy !== destProp.nullPolicy
        ) {
          return false
        }
      }
      return true
    } else if (src instanceof HM.ManyMappedIndex) {
      if (!(dest instanceof HM.ManyMappedIndex)) {
        return false
      }
      if (src.property !== dest.property) {
        return false
      }
      if (src.sortKeys !== dest.sortKeys && src.sortKeys !== "SortKeysNone") {
        return false
      }
      if (
        !this.canSecondaryIndexesMatch(
          src.secondaryIndexes,
          dest.secondaryIndexes
        )
      ) {
        return false
      }
      return true
    } else {
      return false
    }
  }

  addMissingSecondaryIndexesFromRelationship(
    src: HM.SecondaryIndexes,
    dest: HM.SecondaryIndexes
  ) {
    for (const si of src.indexes) {
      const destsi = dest.indexesByName.get(si.name)
      if (destsi == null) {
        if (si instanceof HM.UniqueMappedIndex) {
          const di = new HM.UniqueMappedIndex({
            name: si.name,
            property: si.property,
            sortKeys: si.sortKeys,
          })
          this.addToSecondaryIndexes(dest, di)
        } else if (si instanceof HM.ManyMappedIndex) {
          const secondaryIndexes = new HM.SecondaryIndexes()
          this.addMissingSecondaryIndexesFromRelationship(
            si.secondaryIndexes,
            secondaryIndexes
          )
          const di = new HM.ManyMappedIndex({
            name: si.name,
            property: si.property,
            sortKeys: si.sortKeys,
            secondaryIndexes,
          })
          this.addToSecondaryIndexes(dest, di)
        } else if (si instanceof HM.SortedIndex) {
          const properties: Array<HM.SortedIndexProperty> = []
          for (const sip of si.properties) {
            const dip = new HM.SortedIndexProperty({
              property: sip.property,
              sortDirection: sip.sortDirection,
              nullPolicy: sip.nullPolicy,
            })
            properties.push(dip)
          }
          const di = new HM.SortedIndex({
            name: si.name,
            properties,
          })
          this.addToSecondaryIndexes(dest, di)
        }
      } else if (
        destsi instanceof HM.ManyMappedIndex &&
        si instanceof HM.ManyMappedIndex
      ) {
        // Recursively check the secondary indexes
        this.addMissingSecondaryIndexesFromRelationship(
          si.secondaryIndexes,
          destsi.secondaryIndexes
        )
      } else if (
        destsi instanceof HM.SortedIndex &&
        si instanceof HM.SortedIndex
      ) {
        // Add any properties that haven't already been added
        for (let i = destsi.properties.length; i < si.properties.length; i++) {
          const sip = si.properties[i]
          const dip = new HM.SortedIndexProperty({
            property: sip.property,
            sortDirection: sip.sortDirection,
            nullPolicy: sip.nullPolicy,
          })
          destsi.properties.push(dip)
        }
      }
    }
  }

  capitalize(val: string): string {
    return `${val.substring(0, 1).toUpperCase()}${val.substring(1)}`
  }

  createIndexForRelationship(
    entity: HM.Entity,
    otherEntity: HM.Entity,
    relationship: HM.Relationship
  ): HM.Index {
    const baseName = `by${this.capitalize(relationship.otherKey.name)}`
    const name = this.generateIndexName(otherEntity, baseName)
    switch (relationship.relationshipType) {
      case "has-one":
      case "belongs-to": {
        const ret = new HM.UniqueMappedIndex({
          name,
          property: relationship.otherKey,
          sortKeys: "SortKeysNone",
        })
        return ret
      }
      case "has-many": {
        const secondaryIndexes = new HM.SecondaryIndexes()
        this.addMissingSecondaryIndexesFromRelationship(
          relationship.secondaryIndexes,
          secondaryIndexes
        )
        const ret = new HM.ManyMappedIndex({
          name,
          property: relationship.otherKey,
          sortKeys: "SortKeysNone",
          secondaryIndexes,
        })
        return ret
      }
      default:
        const unhandled: never = relationship.relationshipType
        throw new Error(`Unhandled value ${unhandled}`)
    }
  }

  generateIndexName(entity: HM.Entity, baseName: string) {
    for (let i = 0; true; i++) {
      const nameToTry = i == 0 ? baseName : `${baseName}_${i}`
      if (!entity.declaredClassMembersByName.has(nameToTry)) {
        return nameToTry
      }
    }
  }

  addCreatedIndex(entity: HM.Entity, index: HM.Index): HM.IndexClassMember {
    // Add to the declared members
    const dm = new HM.IndexDeclaredClassMember(index, entity)
    const existingdm = entity.declaredIndexClassMembersByName.get(dm.name)
    if (existingdm != null) {
      throw new Error(
        `Created index "${dm.name}" conflicts with existing index in "${entity.fullName}"`
      )
    }
    entity.declaredIndexClassMembersByName.set(dm.name, dm)
    entity.declaredIndexClassMembers.push(dm)
    entity.declaredClassMembersByName.set(dm.name, dm)
    entity.declaredClassMembers.push(dm)

    // Add to members of all descendants
    for (const e of entity.assignableFrom) {
      const m = new HM.IndexClassMember(dm, e)
      const existingm = entity.indexClassMembersByName.get(m.name)
      if (existingm != null) {
        throw new Error(
          `Created index "${entity.fullName}.${m.name}" conflicts with existing index in "${entity.fullName}"`
        )
      }
      entity.indexClassMembersByName.set(m.name, m)
      entity.indexClassMembers.push(m)
      entity.classMembersByName.set(m.name, m)
      entity.classMembers.push(m)
    }

    // Return the member from the entity
    const ret = entity.indexClassMembersByName.get(index.name)
    if (ret == null) {
      throw new Error(`Unexpected null value`)
    }
    return ret
  }

  assignDependentIndexesToProperties() {
    for (const entity of this.model.allEntities) {
      this.assignDependentIndexesToPropertiesForEntity(entity)
    }
  }

  assignDependentIndexesToPropertiesForEntity(entity: HM.Entity) {
    for (const index of entity.declaredIndexClassMembers) {
      this.assignDependentIndexesToPropertiesForEntityIndex(index)
    }
  }

  assignDependentIndexesToPropertiesForEntityIndex(
    index: HM.IndexDeclaredClassMember
  ) {
    this.assignDependentIndexesToPropertiesForIndex(index, index.index)
  }

  assignDependentIndexesToPropertiesForIndex(
    index: HM.IndexDeclaredClassMember,
    ix: HM.Index
  ) {
    if (ix instanceof HM.UniqueMappedIndex) {
      ix.property.property.dependentIndexes.add(index)
    } else if (ix instanceof HM.ManyMappedIndex) {
      ix.property.property.dependentIndexes.add(index)
      for (const sx of ix.secondaryIndexes.indexes) {
        this.assignDependentIndexesToPropertiesForIndex(index, sx)
      }
    } else if (ix instanceof HM.SortedIndex) {
      for (const sprop of ix.properties) {
        sprop.property.property.dependentIndexes.add(index)
      }
    }
  }

  getIndexProperties(index: HM.Index, properties: Set<HM.PropertyMember>) {}
}
