import {
  sortIndex,
  uniqueHashIndex,
  manyHashIndex,
  indexes,
  HashIndexWithSortedKeys,
} from "crindex-ts"

function generateId() {
  return nextId++
}
let nextId = 1

export function entitiesToJson() {
  return {
    RModel: entitiesByIdToJson(RModel.byId),
    REntity: entitiesByIdToJson(REntity.byId),
    RPackage: entitiesByIdToJson(RPackage.byId),
    RPackageMember: entitiesByIdToJson(RPackageMember.byId),
    REntityInheritance: entitiesByIdToJson(REntityInheritance.byId),
    RProperty: entitiesByIdToJson(RProperty.byId),
    RDeclaredMember: entitiesByIdToJson(RDeclaredMember.byId),
    RMember: entitiesByIdToJson(RMember.byId),
    RDeclaredClassMember: entitiesByIdToJson(RDeclaredClassMember.byId),
    RClassMember: entitiesByIdToJson(RClassMember.byId),
    RIndex: entitiesByIdToJson(RIndex.byId),
    RIndexProperty: entitiesByIdToJson(RIndexProperty.byId),
    RIndexLevel: entitiesByIdToJson(RIndexLevel.byId),
    RIndexLevelProperty: entitiesByIdToJson(RIndexLevelProperty.byId),
    RRelationship: entitiesByIdToJson(RRelationship.byId),
  }
}

export function clearEntities() {
  nextId = 1
  RModelIndexes = createRModelIndexes()
  REntityIndexes = createREntityIndexes()
  RPackageIndexes = createRPackageIndexes()
  RPackageMemberIndexes = createRPackageMemberIndexes()
  REntityInheritanceIndexes = createREntityInheritanceIndexes()
  RPropertyIndexes = createRPropertyIndexes()
  RDeclaredMemberIndexes = createRDeclaredMemberIndexes()
  RMemberIndexes = createRMemberIndexes()
  RDeclaredClassMemberIndexes = createRDeclaredClassMemberIndexes()
  RClassMemberIndexes = createRClassMemberIndexes()
  RIndexIndexes = createRIndexIndexes()
  RIndexPropertyIndexes = createRIndexPropertyIndexes()
  RIndexLevelIndexes = createRIndexLevelIndexes()
  RIndexLevelPropertyIndexes = createRIndexLevelPropertyIndexes()
  RRelationshipIndexes = createRRelationshipIndexes()
}

export function entitiesByIdToJson<E>(ix: HashIndexWithSortedKeys<number, E>) {
  const ret: {[key: string]: Object} = {}
  for (const key of ix.sortedKeys.all) {
    const value = ix.get(key)
    if (typeof value === "object" && value != null) {
      const valueJson = {...value}
      ret[String(key)] = valueJson
    }
  }
  return ret
}

//--------------------------------------------------
export class RModelBase {
  id: number

  constructor() {
    this.id = generateId()
  }
}

//--------------------------------------------------
export class RModel extends RModelBase {
  rootPackageId: number | null = null

  constructor(init: RModelInit) {
    super()
    RModelIndexes.indexes.add(this)
  }

  get rootPackage(): RPackage | null {
    return this.rootPackageId == null
      ? null
      : RPackage.byId.get(this.rootPackageId)
  }

  set rootPackage(val: RPackage | null) {
    this.update(() => (this.rootPackageId = val == null ? null : val.id))
  }

  update(f: () => void) {
    RModelIndexes.indexes.update(this, f)
  }

  static get byId() {
    return RModelIndexes.byName.byId
  }
}

export interface RModelInit {}

function createRModelIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RModel) => e.id),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RModelIndexes = createRModelIndexes()

//--------------------------------------------------
export class REntity extends RModelBase {
  name: string
  packageId: number
  fullName: string
  extendsEntityId: number | null = null

  constructor(init: REntityInit) {
    super()
    this.name = init.name
    this.packageId = init.packageId
    this.fullName = init.fullName
    REntityIndexes.indexes.add(this)
  }

  get package(): RPackage {
    return RPackage.byId.get(this.packageId)
  }

  get extendsEntity(): REntity | null {
    return this.extendsEntityId ? REntity.byId.get(this.extendsEntityId) : null
  }

  set extendsEntity(val: REntity | null) {
    this.update(() => (this.extendsEntityId = val == null ? null : val.id))
  }

  get subclasses(): Array<REntity> {
    return REntity.byExtendsEntityId.get(this.id).toArray()
  }

  get declaredMembers() {
    return RDeclaredMember.byEntityAndName.get(this.id)
  }

  get members() {
    return RMember.byEntityAndName.get(this.id)
  }

  get declaredClassMembers() {
    return RDeclaredClassMember.byEntityAndName.get(this.id)
  }

  get classMembers() {
    return RClassMember.byEntityAndName.get(this.id)
  }

  get ancestors() {
    return REntityInheritance.byDescendant.get(this.id)
  }

  get descendants() {
    return REntityInheritance.byAncestor.get(this.id)
  }

  get referencingRelationships() {
    return RRelationship.byForeignEntityId.get(this.id)
  }

  update(f: () => void) {
    REntityIndexes.indexes.update(this, f)
  }

  static get byId() {
    return REntityIndexes.byName.byId
  }

  static get byPackageIdAndName() {
    return REntityIndexes.byName.byPackageIdAndName
  }

  static get byFullName() {
    return REntityIndexes.byName.byFullName
  }

  static get byExtendsEntityId() {
    return REntityIndexes.byName.byExtendsEntityId
  }
}

export interface REntityInit {
  name: string
  packageId: number
  fullName: string
}

function createREntityIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: REntity) => e.id),
    byPackageIdAndName: manyHashIndex(
      (e: REntity) => e.packageId,
      () => uniqueHashIndex((e: REntity) => e.name)
    ),
    byFullName: uniqueHashIndex((e: REntity) => e.fullName),
    byExtendsEntityId: manyHashIndex(
      (e: REntity) => e.extendsEntityId,
      () => sortIndex((e: REntity) => e.fullName)
    ),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let REntityIndexes = createREntityIndexes()

//--------------------------------------------------
export class RPackage extends RModelBase {
  name: string
  packageId: number | null = null
  fullName: string

  constructor(init: RPackageInit) {
    super()
    this.name = init.name
    this.packageId = init.packageId
    this.fullName = init.fullName
    RPackageIndexes.indexes.add(this)
  }

  get package(): RPackage | null {
    return this.packageId ? RPackage.byId.get(this.packageId) : null
  }

  get members() {
    return RPackageMember.byParentPackageIdAndName.get(this.id)
  }

  get entities() {
    return REntity.byPackageIdAndName.get(this.id)
  }

  get packages() {
    return RPackage.byPackageIdAndName.get(this.id)
  }

  update(f: () => void) {
    RPackageIndexes.indexes.update(this, f)
  }

  static get byId() {
    return RPackageIndexes.byName.byId
  }

  static get byPackageIdAndName() {
    return RPackageIndexes.byName.byPackageIdAndName
  }

  static get byFullName() {
    return RPackageIndexes.byName.byFullName
  }
}

export interface RPackageInit {
  name: string
  packageId: number | null
  fullName: string
}

function createRPackageIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RPackage) => e.id),
    byPackageIdAndName: manyHashIndex(
      (e: RPackage) => e.packageId,
      () => uniqueHashIndex((e: RPackage) => e.name)
    ),
    byFullName: uniqueHashIndex((e: RPackage) => e.fullName),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RPackageIndexes = createRPackageIndexes()

//--------------------------------------------------
export class RPackageMember extends RModelBase {
  name: string
  parentPackageId: number
  fullName: string
  packageId: number | null
  entityId: number | null

  constructor(init: RPackageMemberInit) {
    super()
    this.name = init.name
    this.parentPackageId = init.parentPackageId
    this.fullName = init.fullName
    this.packageId = init.packageId
    this.entityId = init.entityId
    RPackageMemberIndexes.indexes.add(this)
  }

  get parentPackage(): RPackage | null {
    return RPackage.byId.get(this.parentPackageId)
  }

  static get byId() {
    return RPackageMemberIndexes.byName.byId
  }

  get package(): RPackage | null {
    return this.packageId == null ? null : RPackage.byId.get(this.packageId)
  }

  get entity(): REntity | null {
    return this.entityId == null ? null : REntity.byId.get(this.entityId)
  }

  static get byParentPackageId() {
    return RPackageMemberIndexes.byName.byParentPackageId
  }

  static get byParentPackageIdAndName() {
    return RPackageMemberIndexes.byName.byParentPackageIdAndName
  }

  static get byFullName() {
    return RPackageMemberIndexes.byName.byFullName
  }
}

export interface RPackageMemberInit {
  name: string
  parentPackageId: number
  fullName: string
  packageId: number | null
  entityId: number | null
}

function createRPackageMemberIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RPackageMember) => e.id),
    byParentPackageId: manyHashIndex(
      (e: RPackageMember) => e.parentPackageId,
      () => sortIndex((e: RPackageMember) => e.name)
    ),
    byParentPackageIdAndName: manyHashIndex(
      (e: RPackageMember) => e.parentPackageId,
      () => uniqueHashIndex((e: RPackageMember) => e.name)
    ),
    byFullName: uniqueHashIndex((e: RPackageMember) => e.fullName),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RPackageMemberIndexes = createRPackageMemberIndexes()

//--------------------------------------------------
export class REntityInheritance extends RModelBase {
  ancestorId: number
  descendantId: number
  distance: number

  constructor(init: REntityInheritanceInit) {
    super()
    this.ancestorId = init.ancestorId
    this.descendantId = init.descendantId
    this.distance = init.distance
    REntityInheritanceIndexes.indexes.add(this)
  }

  get ancestor(): REntity {
    return REntity.byId.get(this.ancestorId)
  }

  get descendant(): REntity {
    return REntity.byId.get(this.descendantId)
  }

  static get byId() {
    return REntityInheritanceIndexes.byName.byId
  }

  static get byAncestor() {
    return REntityInheritanceIndexes.byName.byAncestor
  }

  static get byDescendant() {
    return REntityInheritanceIndexes.byName.byDescendant
  }
}

export interface REntityInheritanceInit {
  ancestorId: number
  descendantId: number
  distance: number
}

function createREntityInheritanceIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: REntityInheritance) => e.id),
    byAncestor: manyHashIndex(
      (e: REntityInheritance) => e.ancestorId,
      () => sortIndex((e: REntityInheritance) => e.distance)
    ),
    byDescendant: manyHashIndex(
      (e: REntityInheritance) => e.descendantId,
      () => sortIndex((e: REntityInheritance) => e.distance)
    ),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let REntityInheritanceIndexes = createREntityInheritanceIndexes()

//--------------------------------------------------
export class RProperty extends RModelBase {
  propertyType: string
  optional: boolean

  constructor(init: RPropertyInit) {
    super()
    this.propertyType = init.propertyType
    this.optional = init.optional
    RPropertyIndexes.indexes.add(this)
  }

  get declaredMember(): RDeclaredMember {
    return RDeclaredMember.byPropertyId.get(this.id)
  }

  static get byId() {
    return RPropertyIndexes.byName.byId
  }
}

export interface RPropertyInit {
  propertyType: string
  optional: boolean
}

function createRPropertyIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RProperty) => e.id),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RPropertyIndexes = createRPropertyIndexes()

//--------------------------------------------------
export class RDeclaredMember extends RModelBase {
  entityId: number
  name: string
  propertyId: number | null
  relationshipId: number | null

  constructor(init: RDeclaredMemberInit) {
    super()
    this.entityId = init.entityId
    this.name = init.name
    this.propertyId = init.propertyId == null ? null : init.propertyId
    this.relationshipId =
      init.relationshipId == null ? null : init.relationshipId
    RDeclaredMemberIndexes.indexes.add(this)
  }

  get entity(): REntity {
    return REntity.byId.get(this.entityId)
  }

  get property(): RProperty | null {
    return this.propertyId == null ? null : RProperty.byId.get(this.propertyId)
  }

  get relationship(): RRelationship | null {
    return this.relationshipId == null
      ? null
      : RRelationship.byId.get(this.relationshipId)
  }

  get members() {
    return RMember.byDeclaredMemberId.get(this.id)
  }

  static get byId() {
    return RDeclaredMemberIndexes.byName.byId
  }

  static get byEntityAndName() {
    return RDeclaredMemberIndexes.byName.byEntityAndName
  }

  static get byPropertyId() {
    return RDeclaredMemberIndexes.byName.byPropertyId
  }

  static get byRelationshipId() {
    return RDeclaredMemberIndexes.byName.byRelationshipId
  }
}

export interface RDeclaredMemberInit {
  entityId: number
  name: string
  propertyId?: number | null
  relationshipId?: number | null
}

function createRDeclaredMemberIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RDeclaredMember) => e.id),
    byEntityAndName: manyHashIndex(
      (e: RDeclaredMember) => e.entityId,
      () => uniqueHashIndex((e: RDeclaredMember) => e.name)
    ),
    byPropertyId: uniqueHashIndex((e: RDeclaredMember) => e.propertyId),
    byRelationshipId: uniqueHashIndex((e: RDeclaredMember) => e.relationshipId),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RDeclaredMemberIndexes = createRDeclaredMemberIndexes()

//--------------------------------------------------
export class RMember extends RModelBase {
  entityId: number
  declaredMemberId: number
  name: string

  constructor(init: RMemberInit) {
    super()
    this.entityId = init.entityId
    this.declaredMemberId = init.declaredMemberId
    this.name = init.name
    RMemberIndexes.indexes.add(this)
  }

  get entity(): REntity {
    return REntity.byId.get(this.entityId)
  }

  get member(): RDeclaredMember {
    return RDeclaredMember.byId.get(this.declaredMemberId)
  }

  get indexProperties() {
    return RIndexProperty.byPropertyMemberId.get(this.id)
  }

  get relationshipsAsForeignKey() {
    return RRelationship.byForeignKeyPropertyId.get(this.id)
  }

  get relationshipsAsPrimaryKey() {
    return RRelationship.byPrimaryKeyPropertyId.get(this.id)
  }

  static get byId() {
    return RMemberIndexes.byName.byId
  }

  static get byEntityAndName() {
    return RMemberIndexes.byName.byEntityAndName
  }

  static get byDeclaredMemberId() {
    return RMemberIndexes.byName.byDeclaredMemberId
  }
}

export interface RMemberInit {
  entityId: number
  declaredMemberId: number
  name: string
}

function createRMemberIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RMember) => e.id),
    byEntityAndName: manyHashIndex(
      (e: RMember) => e.entityId,
      () => uniqueHashIndex((e: RMember) => e.name)
    ),
    byDeclaredMemberId: manyHashIndex(
      (e: RMember) => e.declaredMemberId,
      () => sortIndex((e: RMember) => e.id)
    ),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RMemberIndexes = createRMemberIndexes()

//--------------------------------------------------
export class RDeclaredClassMember extends RModelBase {
  entityId: number
  name: string
  indexId: number | null

  constructor(init: RDeclaredClassMemberInit) {
    super()
    this.entityId = init.entityId
    this.name = init.name
    this.indexId = init.indexId
    RDeclaredClassMemberIndexes.indexes.add(this)
  }

  get entity(): REntity {
    return REntity.byId.get(this.entityId)
  }

  get index(): RIndex | null {
    return this.indexId == null ? null : RIndex.byId.get(this.indexId)
  }

  static get byId() {
    return RDeclaredClassMemberIndexes.byName.byId
  }

  static get byEntityAndName() {
    return RDeclaredClassMemberIndexes.byName.byEntityAndName
  }

  static get byIndexId() {
    return RDeclaredClassMemberIndexes.byName.byIndexId
  }
}

export interface RDeclaredClassMemberInit {
  entityId: number
  name: string
  indexId: number | null
}

function createRDeclaredClassMemberIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RDeclaredClassMember) => e.id),
    byEntityAndName: manyHashIndex(
      (e: RDeclaredClassMember) => e.entityId,
      () => uniqueHashIndex((e: RDeclaredClassMember) => e.name)
    ),
    byIndexId: uniqueHashIndex((e: RDeclaredClassMember) => e.indexId),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RDeclaredClassMemberIndexes = createRDeclaredClassMemberIndexes()

//--------------------------------------------------
export class RClassMember extends RModelBase {
  entityId: number
  declaredClassMemberId: number
  name: string

  constructor(init: RClassMemberInit) {
    super()
    this.entityId = init.entityId
    this.declaredClassMemberId = init.declaredClassMemberId
    this.name = init.name
    RClassMemberIndexes.indexes.add(this)
  }

  get entity(): REntity {
    return REntity.byId.get(this.entityId)
  }

  get classMember(): RDeclaredClassMember {
    return RDeclaredClassMember.byId.get(this.declaredClassMemberId)
  }

  static get byId() {
    return RClassMemberIndexes.byName.byId
  }

  static get byEntityAndName() {
    return RClassMemberIndexes.byName.byEntityAndName
  }
}

export interface RClassMemberInit {
  entityId: number
  declaredClassMemberId: number
  name: string
}

function createRClassMemberIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RClassMember) => e.id),
    byEntityAndName: manyHashIndex(
      (e: RClassMember) => e.entityId,
      () => uniqueHashIndex((e: RClassMember) => e.name)
    ),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RClassMemberIndexes = createRClassMemberIndexes()

//--------------------------------------------------
export class RIndex extends RModelBase {
  constructor(init: RIndexInit) {
    super()
    RIndexIndexes.indexes.add(this)
  }

  get properties() {
    return RIndexProperty.byIndexIdAndOrd.get(this.id)
  }

  get declaredClassMember(): RDeclaredClassMember {
    return RDeclaredClassMember.byIndexId.get(this.id)
  }

  get levels() {
    return RIndexLevel.byIndexAndOrd.get(this.id)
  }

  static get byId() {
    return RIndexIndexes.byName.byId
  }
}

export interface RIndexInit {}

function createRIndexIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RIndex) => e.id),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RIndexIndexes = createRIndexIndexes()

//--------------------------------------------------
export class RIndexProperty extends RModelBase {
  indexId: number
  ord: number
  propertyMemberId: number
  indexType: RIndexType
  withSortedKeys: boolean
  sortDirection: RIndexSortDirection
  nullPolicy: RIndexNullPolicy

  constructor(init: RIndexPropertyInit) {
    super()
    this.indexId = init.indexId
    this.ord = init.ord
    this.propertyMemberId = init.propertyMemberId
    this.indexType = init.indexType
    this.withSortedKeys = init.withSortedKeys
    this.sortDirection = init.sortDirection
    this.nullPolicy = init.nullPolicy
    RIndexPropertyIndexes.indexes.add(this)
  }

  get propertyMember(): RMember {
    return RMember.byId.get(this.propertyMemberId)
  }

  get index(): RIndex {
    return RIndex.byId.get(this.indexId)
  }

  static get byId() {
    return RIndexPropertyIndexes.byName.byId
  }

  static get byIndexIdAndOrd() {
    return RIndexPropertyIndexes.byName.byIndexIdAndOrd
  }

  static get byPropertyMemberId() {
    return RIndexPropertyIndexes.byName.byPropertyMemberId
  }
}

export interface RIndexPropertyInit {
  indexId: number
  ord: number
  propertyMemberId: number
  indexType: RIndexType
  withSortedKeys: boolean
  sortDirection: RIndexSortDirection
  nullPolicy: RIndexNullPolicy
}

function createRIndexPropertyIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RIndexProperty) => e.id),
    byIndexIdAndOrd: manyHashIndex(
      (e: RIndexProperty) => e.indexId,
      () => sortIndex((e: RIndexProperty) => e.ord)
    ),
    byPropertyMemberId: manyHashIndex(
      (e: RIndexProperty) => e.propertyMemberId,
      () => sortIndex((e: RIndexProperty) => e.id)
    ),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RIndexPropertyIndexes = createRIndexPropertyIndexes()

export type RIndexType = "ManyHash" | "UniqueHash" | "Sort"

export type RIndexSortDirection = "Ascending" | "Descending"

export type RIndexNullPolicy = "IgnoreNull" | "NullFirst" | "NullLast"

//--------------------------------------------------
export class RIndexLevel extends RModelBase {
  indexId: number
  ord: number
  indexType: RIndexType

  constructor(init: RIndexLevelInit) {
    super()
    this.indexId = init.indexId
    this.ord = init.ord
    this.indexType = init.indexType
    RIndexLevelIndexes.indexes.add(this)
  }

  get properties() {
    return RIndexLevelProperty.byIndexLevelAndOrd.get(this.id)
  }

  get declaredClassMember(): RDeclaredClassMember {
    return RDeclaredClassMember.byIndexId.get(this.id)
  }

  static get byId() {
    return RIndexLevelIndexes.byName.byId
  }

  static get byIndexAndOrd() {
    return RIndexLevelIndexes.byName.byIndexAndOrd
  }
}

export interface RIndexLevelInit {
  indexId: number
  ord: number
  indexType: RIndexType
}

function createRIndexLevelIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RIndexLevel) => e.id),
    byIndexAndOrd: manyHashIndex(
      (e: RIndexLevel) => e.indexId,
      () => sortIndex((e: RIndexLevel) => e.ord)
    ),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RIndexLevelIndexes = createRIndexLevelIndexes()

//--------------------------------------------------
export class RIndexLevelProperty extends RModelBase {
  indexLevelId: number
  indexPropertyId: number
  ord: number

  constructor(init: RIndexLevelPropertyInit) {
    super()
    this.indexLevelId = init.indexLevelId
    this.indexPropertyId = init.indexPropertyId
    this.ord = init.ord
    RIndexLevelPropertyIndexes.indexes.add(this)
  }

  get indexProperty() {
    return RIndexProperty.byId.get(this.indexPropertyId)
  }

  static get byId() {
    return RIndexLevelPropertyIndexes.byName.byId
  }

  static get byIndexLevelAndOrd() {
    return RIndexLevelPropertyIndexes.byName.byIndexLevelAndOrd
  }
}

export interface RIndexLevelPropertyInit {
  indexLevelId: number
  indexPropertyId: number
  ord: number
}

function createRIndexLevelPropertyIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RIndexLevelProperty) => e.id),
    byIndexLevelAndOrd: manyHashIndex(
      (e: RIndexLevelProperty) => e.indexLevelId,
      () => sortIndex((e: RIndexLevelProperty) => e.ord)
    ),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RIndexLevelPropertyIndexes = createRIndexLevelPropertyIndexes()

//--------------------------------------------------
export class RRelationship extends RModelBase {
  relationshipType: RRelationshipType
  dependentPolicy: RRelationshipDependentPolicy
  optional: boolean
  foreignEntityId: number
  foreignKeyPropertyId: number
  primaryKeyPropertyId: number
  indexId: number

  constructor(init: RRelationshipInit) {
    super()
    this.relationshipType = init.relationshipType
    this.dependentPolicy = init.dependentPolicy
    this.optional = init.optional
    this.foreignEntityId = init.foreignEntity.id
    this.foreignKeyPropertyId = init.foreignKeyProperty.id
    this.primaryKeyPropertyId = init.primaryKeyProperty.id
    this.indexId = init.indexId
    RRelationshipIndexes.indexes.add(this)
  }

  get foreignEntity(): REntity {
    return REntity.byId.get(this.foreignEntityId)
  }

  get foreignKeyProperty(): RMember {
    return RMember.byId.get(this.foreignKeyPropertyId)
  }

  get primaryKeyProperty(): RMember {
    return RMember.byId.get(this.primaryKeyPropertyId)
  }

  get index():RIndex {
    return RIndex.byId.get(this.indexId)
  }

  static get byId() {
    return RRelationshipIndexes.byName.byId
  }

  static get byForeignEntityId() {
    return RRelationshipIndexes.byName.byForeignEntityId
  }

  static get byForeignKeyPropertyId() {
    return RRelationshipIndexes.byName.byForeignKeyPropertyId
  }

  static get byPrimaryKeyPropertyId() {
    return RRelationshipIndexes.byName.byPrimaryKeyPropertyId
  }
}

export interface RRelationshipInit {
  relationshipType: RRelationshipType
  dependentPolicy: RRelationshipDependentPolicy
  optional: boolean
  foreignEntity: REntity
  foreignKeyProperty: RMember
  primaryKeyProperty: RMember
  indexId: number
}

function createRRelationshipIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RRelationship) => e.id),
    byForeignEntityId: manyHashIndex(
      (e: RRelationship) => e.foreignEntityId,
      () => sortIndex((e: RRelationship) => e.id)
    ),
    byForeignKeyPropertyId: manyHashIndex(
      (e: RRelationship) => e.foreignKeyPropertyId,
      () => sortIndex((e: RRelationship) => e.id)
    ),
    byPrimaryKeyPropertyId: manyHashIndex(
      (e: RRelationship) => e.primaryKeyPropertyId,
      () => sortIndex((e: RRelationship) => e.id)
    ),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RRelationshipIndexes = createRRelationshipIndexes()

export type RRelationshipType = "has-many" | "has-one" | "belongs-to"
export type RRelationshipDependentPolicy = "destroy" | "nullify" | "ignore"

//--------------------------------------------------
