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

  // All the "declared members" sharing the same namespace
  // (properties, relationships, etc.)
  declaredIndexClassMembers: Array<IndexDeclaredClassMember> = []
  declaredIndexClassMemberByName = new Map<string, IndexDeclaredClassMember>()
  declaredClassMembers: Array<DeclaredClassMember> = []
  declaredClassMemberByName = new Map<string, DeclaredClassMember>()

  // Includes inherited members
  classMembers: Array<ClassMember> = []
  classMemberByName = new Map<string, ClassMember>()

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

export class DeclaredClassMember {
  constructor(public name: string) {}
}

export class IndexDeclaredClassMember extends DeclaredClassMember {
  constructor(public index: Index, entity: Entity) {
    super(index.name)
  }
}

export class ClassMember {
  constructor(
    public declaredClassMember: DeclaredClassMember,
    public entity: Entity
  ) {}

  get name() {
    return this.declaredClassMember.name
  }
}

export class IndexClassMember extends ClassMember {
  constructor(public index: IndexDeclaredClassMember, public entity: Entity) {
    super(index, entity)
  }
}

export interface IndexProps {
  name: string
  fullName: string
}

export class Index {
  constructor(public props: IndexProps) {}

  get name() {
    return this.props.name
  }
}

export interface MappedIndexProps extends IndexProps {
  name: string
  property: PropertyMember
}

export class MappedIndex extends Index {
  constructor(public props: MappedIndexProps) {
    super(props)
  }
}

export interface ManyMappedIndexProps extends MappedIndexProps {
  secondaryIndexes: Array<Index>
  secondaryIndexByName: Map<string, Index>
}

export class ManyMappedIndex extends MappedIndex {
  constructor(public props: ManyMappedIndexProps) {
    super(props)
  }
}

export interface UniqueMappedIndexProps extends MappedIndexProps {}

export class UniqueMappedIndex extends MappedIndex {
  constructor(public props: UniqueMappedIndexProps) {
    super(props)
  }
}

export interface SortedIndexProps extends IndexProps {
  properties: Array<SortIndexProperty>
}

export class SortedIndex extends Index {
  constructor(public props: SortedIndexProps) {
    super(props)
  }
}

export interface SortIndexPropertyProps {
  property: PropertyMember
  sortDirection: SortDirection
}

export type SortDirection = "asc" | "desc"

export class SortIndexProperty {
  constructor(public props: SortIndexPropertyProps) {}
}
