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

    // FIXME - create members from declaredMembers

    return this.model
  }

  createEntities() {
    for (const item of this.model.src.items) {
      if (item.type === "Entity") {
        this.createEntity(item)
      }
    }
  }

  createEntity(src: AST.Entity) {
    const name = src.name
    if (this.model.entityByName.has(name)) {
      throw new Error(`Entity "${name}" is declared mutliple times`)
    }
    const entity = new HM.Entity(src, name, this.model)
    this.model.entityByName.set(name, entity)
    this.model.entities.push(entity)
  }

  createDeclaredProperties() {
    for (const entity of this.model.entities) {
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
    if (entity.declaredMemberByName.has(name)) {
      throw new Error(
        `Property "${name}" collides with another member of the same name in entity "${entity.name}"`
      )
    }
    const type = this.createType(src.propertyType)
    const property = new HM.Property(src, name, type)
    const declaredMember = new HM.PropertyDeclaredMember(property, entity)
    entity.declaredPropertyMembers.push(declaredMember)
    entity.declaredPropertyMemberByName.set(name, declaredMember)
    entity.declaredMembers.push(declaredMember)
    entity.declaredMemberByName.set(name, declaredMember)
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
    for (const entity of this.model.entities) {
      if (entity.src.extendsEntity != null) {
        const extendsEntityDecl = entity.src.extendsEntity
        const extendsEntity = this.model.entityByName.get(extendsEntityDecl)
        if (extendsEntity == null) {
          throw new Error(
            `Entity "${entity.name}" declares that it extends non-existent entity "${extendsEntityDecl}"`
          )
        }
        entity.extendsEntity = extendsEntity
      } else {
        entity.extendsEntity = null
      }
    }
  }

  detectExtendsCycles() {
    for (const entity of this.model.entities) {
      this.detectEntityExtendsCycle(entity)
    }
  }

  detectEntityExtendsCycle(entity: HM.Entity) {
    for (let e = entity.extendsEntity; e != null; e = e.extendsEntity) {
      if (e === entity) {
        throw new Error(
          `Entity "${entity.name}" directly or indirectly extends itself`
        )
      }
    }
  }

  assignAssignableTo() {
    for (const entity of this.model.entities) {
      this.assignEntityAssignableTo(entity)
    }
  }

  assignEntityAssignableTo(entity: HM.Entity) {
    for (let e: HM.Entity | null = entity; e != null; e = e.extendsEntity) {
      entity.assignableTo.push(e)
    }
  }

  assignAssignableFrom() {
    for (const entity of this.model.entities) {
      this.assignEntityAssignableFrom(entity)
    }
  }

  assignEntityAssignableFrom(entity: HM.Entity) {
    for (const e of entity.assignableTo) {
      e.assignableFrom.push(entity)
    }
  }

  createPropertyMembers() {
    for (const entity of this.model.entities) {
      this.createEntityPropertyMembers(entity)
    }
  }

  createEntityPropertyMembers(entity: HM.Entity) {
    for (let e: HM.Entity | null = entity; e != null; e = e.extendsEntity) {
      this.createEntityPropertyMembersFrom(entity, e)
    }
  }

  createEntityPropertyMembersFrom(dest: HM.Entity, src: HM.Entity) {
    for (const dm of dest.declaredPropertyMembers) {
      if (dest.propertyMemberByName.has(dm.name)) {
        throw new Error(
          `Entity member ${dest.name}.${dm.name} conflicts with a member of the same name in inherited Entity ${src.name}`
        )
      }
      const member = new HM.PropertyMember(dm, dest)
      dest.propertyMembers.push(member)
      dest.propertyMemberByName.set(member.name, member)
    }
  }

  createRelationships() {
    for (const entity of this.model.entities) {
      this.createEntityRelationships(entity)
    }
  }

  createEntityRelationships(entity: HM.Entity) {
    for (const item of entity.src.items) {
      if (item.type === "EntityRelationship") {
        this.createEntityRelationship(entity, item)
      }
    }
  }

  createEntityRelationship(
    entity: HM.Entity,
    relationship: AST.EntityRelationship
  ) {
    const name = relationship.name
    const relationshipType = relationship.relationshipType
    const otherEntity = this.model.entityByName.get(relationship.otherEntity)
    if (otherEntity == null) {
      throw new Error(
        `Relationship "${entity.name}.${name}" references Entity "${relationship.otherEntity}" which is not found`
      )
    }
    const otherKey = otherEntity.propertyMemberByName.get(relationship.otherKey)
    if (otherKey == null) {
      throw new Error(
        `Relationship "${entity.name}.${name}" references property "${otherEntity.name}.${relationship.otherKey}" which is not found`
      )
    }
    const ourKey = entity.propertyMemberByName.get(relationship.ourKey)
    if (ourKey == null) {
      throw new Error(
        `Relationship "${entity.name}.${name}" references property "${entity.name}.${relationship.ourKey}" which is not found`
      )
    }
    const r = new HM.Relationship(relationship, {
      name,
      relationshipType,
      otherEntity,
      otherKey,
      ourKey,
    })
    const declaredMember = new HM.RelationshipDeclaredMember(r, entity)
    entity.declaredRelationshipMembers.push(declaredMember)
    entity.declaredRelationshipMemberByName.set(name, declaredMember)
    entity.declaredMembers.push(declaredMember)
    entity.declaredMemberByName.set(name, declaredMember)
  }

  createDeclaredIndexes() {
    for (const entity of this.model.entities) {
      this.createEntityDeclaredIndexes(entity)
    }
  }

  createIndexClassMembers() {
    for (const entity of this.model.entities) {
      this.createEntityIndexClassMembers(entity)
    }
  }

  createEntityIndexClassMembers(entity: HM.Entity) {
    for (let e: HM.Entity | null = entity; e != null; e = e.extendsEntity) {
      for (const dm of e.declaredIndexClassMembers) {
        const existing = entity.indexClassMemberByName.get(dm.name)
        if (existing != null) {
          throw new Error(
            `Index "${e.name}.${dm.name}" conflicts with index of the same name "${existing.entity.name}.${existing.name}"`
          )
        }
        const m = new HM.IndexClassMember(dm, entity)
        entity.indexClassMembers.push(m)
        entity.indexClassMemberByName.set(m.name, m)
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
    if (entity.declaredMemberByName.has(name)) {
      throw new Error(
        `Index "${name}" collides with another member of the same name in entity "${entity.name}"`
      )
    }
    const index = this.createIndex(
      entity,
      src.index.name,
      src.index.name,
      src.index
    )
    const declaredMember = new HM.IndexDeclaredClassMember(index, entity)
    entity.declaredIndexClassMembers.push(declaredMember)
    entity.declaredIndexClassMemberByName.set(name, declaredMember)
    entity.declaredClassMembers.push(declaredMember)
    entity.declaredClassMemberByName.set(name, declaredMember)
  }

  createIndex(
    entity: HM.Entity,
    name: string,
    fullName: string,
    src: AST.NamedIndexDefinition
  ): HM.Index {
    switch (src.index.type) {
      case "MappedIndexDefinition":
        return this.createMappedIndex(entity, name, fullName, src.index)
      case "SortedIndexDefinition":
        return this.createSortedIndex(entity, name, fullName, src.index)
    }
  }

  createMappedIndex(
    entity: HM.Entity,
    name: string,
    fullName: string,
    src: AST.MappedIndexDefinition
  ): HM.MappedIndex {
    const property = entity.propertyMemberByName.get(src.property)
    if (property == null) {
      throw new Error(
        `Index "${entity.name}.${fullName}" references non-existent property "${src.property}"`
      )
    }
    if (this.hasUniqueOption(src.options)) {
      return this.createUniqueMappedIndex(entity, name, fullName, property, src)
    } else {
      return this.createManyMappedIndex(entity, name, fullName, property, src)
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
    name: string,
    fullName: string,
    property: HM.PropertyMember,
    src: AST.MappedIndexDefinition
  ): HM.MappedIndex {
    if (src.secondaryIndexes.length > 0) {
      throw new Error(
        `Mapped index "${entity.name}.${fullName}" may not define secondary indexes since it is marked as "uniq"`
      )
    }
    return new HM.UniqueMappedIndex({
      name,
      fullName,
      property,
    })
  }

  createManyMappedIndex(
    entity: HM.Entity,
    name: string,
    fullName: string,
    property: HM.PropertyMember,
    src: AST.MappedIndexDefinition
  ): HM.MappedIndex {
    const secondaryIndexes: Array<HM.Index> = []
    const secondaryIndexByName = new Map<string, HM.Index>()

    for (const si of src.secondaryIndexes) {
      if (secondaryIndexByName.has(si.name)) {
        throw new Error(
          `Mapped index "${entity.name}.${fullName}" defines multiple secondary indexes with name "${si.name}"`
        )
      }
      const siFullName = `${fullName}.${si.name}`
      const secondaryIndex = this.createIndex(entity, si.name, siFullName, si)
      secondaryIndexes.push(secondaryIndex)
      secondaryIndexByName.set(si.name, secondaryIndex)
    }

    return new HM.ManyMappedIndex({
      name,
      fullName,
      property,
      secondaryIndexes,
      secondaryIndexByName,
    })
  }

  createSortedIndex(
    entity: HM.Entity,
    name: string,
    fullName: string,
    src: AST.SortedIndexDefinition
  ): HM.SortedIndex {
    const properties: Array<HM.SortIndexProperty> = []
    for (const p of src.properties) {
      const property = entity.propertyMemberByName.get(p.property)
      if (property == null) {
        throw new Error(
          `Index "${entity.name}.${fullName}" references non-existent property "${p.property}"`
        )
      }
      let direction: HM.SortDirection | null = null
      for (const option of p.options) {
        if (option === "asc") {
          if (direction === "desc") {
            throw new Error(
              `Property "${p.property}" of index "${entity.name}.${fullName}" may not specify both "asc" and "desc"`
            )
          }
          direction = "asc"
        } else if (option === "desc") {
          if (direction === "asc") {
            throw new Error(
              `Property "${p.property}" of index "${entity.name}.${fullName}" may not specify both "asc" and "desc"`
            )
          }
          direction = "desc"
        }
      }
      const sprop = new HM.SortIndexProperty({
        property,
        sortDirection: direction || "asc",
      })
    }
    return new HM.SortedIndex({
      name,
      fullName,
      properties,
    })
  }

  assignIndexesToRelationships() {
    for (const entity of this.model.entities) {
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
    // Search the indexes on the other entity
    const otherEntity = relationship.relationship.otherEntity
    for (const im of otherEntity.indexClassMembers) {
      // FIXME - implement this
    }
  }

  addCreatedIndex(entity: HM.Entity, index: HM.Index) {
    // Add to the declared members
    const dm = new HM.IndexDeclaredClassMember(index, entity)
    const existingdm = entity.declaredIndexClassMemberByName.get(dm.name)
    if (existingdm != null) {
      throw new Error(
        `Created index "${dm.name}" conflicts with existing index in "${entity.name}"`
      )
    }
    entity.declaredIndexClassMemberByName.set(dm.name, dm)
    entity.declaredIndexClassMembers.push(dm)
    entity.declaredClassMemberByName.set(dm.name, dm)
    entity.declaredClassMembers.push(dm)

    // Add to members of all descendants
    for (const e of entity.assignableFrom) {
      const m = new HM.IndexClassMember(dm, e)
      const existingm = entity.indexClassMemberByName.get(m.name)
      if (existingm != null) {
        throw new Error(
          `Created index "${entity}.${m.name}" conflicts with existing index in "${entity.name}"`
        )
      }
      entity.indexClassMemberByName.set(m.name, m)
      entity.indexClassMembers.push(m)
      entity.classMemberByName.set(m.name, m)
      entity.classMembers.push(m)
    }
  }
}
