import {AST} from "./internal"

export class Model {
  entities: Array<Entity> = []
  entityByName = new Map<string, Entity>()

  constructor(public src: AST.ModelFile) {}
}

export class Entity {
  declaredMembers: Array<DeclaredMember> = []
  declaredMemberByName = new Map<string, DeclaredMember>()
  members: Array<Member> = []
  memberByName = new Map<string, Member>()
  extendsEntity: Entity | null = null

  constructor(public src: AST.Entity, public name: string, model: Model) {}
}

export class Property {
  constructor(
    public src: AST.EntityProperty,
    public name: string,
    public type: Type
  ) {}
}

export class DeclaredMember {
  constructor(public name: string) {}
}

export class PropertyDeclaredMember extends DeclaredMember {
  constructor(public property: Property, entity: Entity) {
    super(property.name)
  }
}

export class Member {
  constructor(public declaredMember: DeclaredMember, public entity: Entity) {}

  get name() {
    return this.declaredMember.name
  }
}

export class PropertyMember extends Member {
  constructor(public property: PropertyDeclaredMember, public entity: Entity) {
    super(property, entity)
  }

  get name() {
    return this.declaredMember.name
  }
}

export class Type {}

export class PrimitiveType extends Type {
  constructor(public typeName: AST.PrimitiveTypeName) {
    super()
  }
}

export class ImportedType extends Type {
  constructor(public typeName: string) {
    super()
  }
}
