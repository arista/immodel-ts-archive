import {AST} from "./internal"

export class Model {
  entities: Array<Entity> = []
  entityByName = new Map<string, Entity>()

  constructor(public src: AST.ModelFile) {}
}

export class Entity {
  // All the "declared members" sharing the same namespace
  // (properties, relationships, etc.)
  declaredPropertyMembers: Array<PropertyDeclaredMember> = []
  declaredPropertyMemberByName = new Map<string, PropertyDeclaredMember>()
  declaredRelationshipMembers: Array<RelationshipDeclaredMember> = []
  declaredRelationshipMemberByName = new Map<
    string,
    RelationshipDeclaredMember
  >()
  declaredMembers: Array<DeclaredMember> = []
  declaredMemberByName = new Map<string, DeclaredMember>()

  // Includes inherited members
  propertyMembers: Array<PropertyMember> = []
  propertyMemberByName = new Map<string, PropertyMember>()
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

export class RelationshipDeclaredMember extends DeclaredMember {
  constructor(public relationship: Relationship, entity: Entity) {
    super(relationship.name)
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
}

export class RelationshipMember extends Member {
  constructor(
    public relationship: RelationshipDeclaredMember,
    public entity: Entity
  ) {
    super(relationship, entity)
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

export interface RelationshipProps {
  name: string
  relationshipType: AST.RelationshipType
  otherEntity: Entity
  otherKey: PropertyMember
  ourKey: PropertyMember
}

export class Relationship {
  constructor(
    public src: AST.EntityRelationship,
    public props: RelationshipProps
  ) {}

  get name() {
    return this.props.name
  }
}
