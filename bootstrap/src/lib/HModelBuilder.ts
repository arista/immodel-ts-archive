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
    this.createPropertyMembers()
    this.createRelationships()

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
      dest.members.push(member)
      dest.memberByName.set(member.name, member)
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
}
