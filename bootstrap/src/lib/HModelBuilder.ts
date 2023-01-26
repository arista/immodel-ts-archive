import {AST, HM} from "./internal"

export class HModelBuilder {
  model: HM.Model

  constructor(src: AST.ModelFile) {
    this.model = new HM.Model(src)
  }

  build() {
    this.createEntities()
    this.createDeclaredProperties()
    this.assignExtendsEntity()
    this.detectExtendsCycles()
    this.preliminaryAssignMembers()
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

  preliminaryAssignMembers() {
    for (const entity of this.model.entities) {
      this.preliminaryAssignEntityMember(entity)
    }
  }

  preliminaryAssignEntityMember(entity: HM.Entity) {
    for (let e: HM.Entity | null = entity; e != null; e = e.extendsEntity) {
      this.preliminaryAssignEntityMembersFrom(entity, e)
    }
  }

  preliminaryAssignEntityMembersFrom(dest: HM.Entity, src: HM.Entity) {
    for (const dm of dest.declaredMembers) {
      if (dest.memberByName.has(dm.name)) {
        throw new Error(
          `Entity member ${dest.name}.${dm.name} conflicts with a member of the same name in inherited Entity ${src.name}`
        )
      }
      const member = this.createMember(dm, dest)
      dest.members.push(member)
      dest.memberByName.set(member.name, member)
    }
  }

  createMember(declaredMember: HM.DeclaredMember, entity: HM.Entity) {
    if (declaredMember instanceof HM.PropertyDeclaredMember) {
      return new HM.PropertyMember(declaredMember, entity)
    } else {
      throw new Error(
        `Unhandled declared member ${declaredMember.constructor.name}`
      )
    }
  }
}
