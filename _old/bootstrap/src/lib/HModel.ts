import {AST} from "./internal"
import {notNull} from "./notNull"

export class Model {
  allEntities: Array<Entity> = []
  allEntitiesByFullName = new Map<string, Entity>()
  allDomains: Array<Domain> = []
  allDomainsByFullName = new Map<string, Domain>()

  topLevelDomain = new Domain()

  constructor(public src: AST.ModelFile) {}
}

export class Domain {
  domains: Array<NamedDomain> = []
  domainsBySimpleName = new Map<string, NamedDomain>()
  entities: Array<Entity> = []
  entitiesBySimpleName = new Map<string, Entity>()

  constructor() {}

  get fullName(): string | null {
    return null
  }

  toFullName(simpleName: string) {
    return simpleName
  }

  get empty() {
    if (this.entities.length > 0) {
      return false
    }
    if (this.domains.length === 0) {
      return true
    }
    for (const domain of this.domains) {
      if (!domain.empty) {
        return false
      }
    }
  }
}

export class NamedDomain extends Domain {
  constructor(public _fullName: string, public simpleName: string) {
    super()
  }

  get fullName(): string | null {
    return this._fullName
  }

  toFullName(simpleName: string) {
    return `${this.fullName}.${simpleName}`
  }
}

export interface EntityProps {
  domain: Domain
  fullName: string
  simpleName: string
}

export class Entity {
  // All the "declared members" sharing the same namespace
  // (properties, relationships, etc.)
  declaredPropertyMembers: Array<PropertyDeclaredMember> = []
  declaredPropertyMembersByName = new Map<string, PropertyDeclaredMember>()
  declaredRelationshipMembers: Array<RelationshipDeclaredMember> = []
  declaredRelationshipMembersByName = new Map<
    string,
    RelationshipDeclaredMember
  >()
  declaredMembers: Array<DeclaredMember> = []
  declaredMembersByName = new Map<string, DeclaredMember>()

  // Includes inherited members
  propertyMembers: Array<PropertyMember> = []
  propertyMembersByName = new Map<string, PropertyMember>()
  relationshipMembers: Array<RelationshipMember> = []
  relationshipMembersByName = new Map<string, RelationshipMember>()
  members: Array<Member> = []
  membersByName = new Map<string, Member>()

  // All the "declared class members" sharing the same namespace
  // (properties, relationships, etc.)
  declaredIndexClassMembers: Array<IndexDeclaredClassMember> = []
  declaredIndexClassMembersByName = new Map<string, IndexDeclaredClassMember>()
  declaredClassMembers: Array<DeclaredClassMember> = []
  declaredClassMembersByName = new Map<string, DeclaredClassMember>()

  // Includes inherited members
  indexClassMembers: Array<IndexClassMember> = []
  indexClassMembersByName = new Map<string, IndexClassMember>()
  classMembers: Array<ClassMember> = []
  classMembersByName = new Map<string, ClassMember>()

  // All the Entity types that this can be assigned to (i.e., this
  // plus ancestors)
  assignableTo: Array<Entity> = []

  // All the Entity types that this can be assigned from (i.e., this
  // plus descendants)
  assignableFrom: Array<Entity> = []

  // The direct superclass, if any
  extendsEntity: Entity | null = null

  constructor(public src: AST.Entity, public props: EntityProps) {}

  get domain() {
    return this.props.domain
  }

  get fullName() {
    return this.props.fullName
  }

  get simpleName() {
    return this.props.simpleName
  }
}

export class Property {
  constructor(
    public src: AST.EntityProperty,
    public name: string,
    public type: Type,
    public requirement: Requirement
  ) {}
}

export type Requirement = "nonNull" | "nullable" | "nonNullAssertion"

export class DeclaredMember {
  constructor(public name: string) {}
}

export class PropertyDeclaredMember extends DeclaredMember {
  dependentIndexes = new Set<IndexDeclaredClassMember>()

  constructor(public property: Property, public entity: Entity) {
    super(property.name)
  }
}

export class RelationshipDeclaredMember extends DeclaredMember {
  constructor(public relationship: Relationship, public entity: Entity) {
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
  constructor(public property: PropertyDeclaredMember, entity: Entity) {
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
  optional: boolean
  otherEntity: Entity
  otherKey: PropertyMember
  ourKey: PropertyMember
  secondaryIndexes: SecondaryIndexes
}

export class Relationship {
  _index: IndexClassMember | null = null
  constructor(
    public src: AST.EntityRelationship,
    public props: RelationshipProps
  ) {}

  get name() {
    return this.props.name
  }

  get relationshipType() {
    return this.props.relationshipType
  }

  get optional() {
    return this.props.optional
  }

  get otherEntity() {
    return this.props.otherEntity
  }

  get otherKey() {
    return this.props.otherKey
  }

  get ourKey() {
    return this.props.ourKey
  }

  get secondaryIndexes() {
    return this.props.secondaryIndexes
  }

  get index(): IndexClassMember {
    return notNull(this._index)
  }

  set index(index: IndexClassMember) {
    this._index = index
  }
}

export class DeclaredClassMember {
  constructor(public name: string) {}
}

export class IndexDeclaredClassMember extends DeclaredClassMember {
  constructor(public index: Index, public entity: Entity) {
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
}

export class Index {
  constructor(public props: IndexProps) {}

  get name() {
    return this.props.name
  }
}

export interface MappedIndexProps extends IndexProps {
  property: PropertyMember
  sortKeys: SortKeys
}

export class MappedIndex extends Index {
  constructor(public props: MappedIndexProps) {
    super(props)
  }

  get name() {
    return this.props.name
  }

  get property() {
    return this.props.property
  }

  get sortKeys() {
    return this.props.sortKeys
  }
}

export type SortKeys = "SortKeysNone" | "SortKeysAsc" | "SortKeysDesc"

export class SecondaryIndexes {
  indexes: Array<Index> = []
  indexesByName = new Map<string, Index>()
}

export interface ManyMappedIndexProps extends MappedIndexProps {
  secondaryIndexes: SecondaryIndexes
}

export class ManyMappedIndex extends MappedIndex {
  constructor(public props: ManyMappedIndexProps) {
    super(props)
  }

  get secondaryIndexes() {
    return this.props.secondaryIndexes
  }
}

export interface UniqueMappedIndexProps extends MappedIndexProps {}

export class UniqueMappedIndex extends MappedIndex {
  constructor(public props: UniqueMappedIndexProps) {
    super(props)
  }
}

export interface SortedIndexProps extends IndexProps {
  properties: Array<SortedIndexProperty>
}

export class SortedIndex extends Index {
  constructor(public props: SortedIndexProps) {
    super(props)
  }

  get properties() {
    return this.props.properties
  }
}

export interface SortedIndexPropertyProps {
  property: PropertyMember
  sortDirection: SortDirection
  nullPolicy: NullPolicy
}

export type SortDirection = "asc" | "desc"

export type NullPolicy = "IgnoreNull" | "NullFirst" | "NullLast"

export class SortedIndexProperty {
  constructor(public props: SortedIndexPropertyProps) {}

  get property() {
    return this.props.property
  }

  get sortDirection() {
    return this.props.sortDirection
  }

  get nullPolicy() {
    return this.props.nullPolicy
  }
}
