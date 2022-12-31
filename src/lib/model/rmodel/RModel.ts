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
    REntityInheritance: entitiesByIdToJson(REntityInheritance.byId),
    RDeclaredProperty: entitiesByIdToJson(RDeclaredProperty.byId),
    RProperty: entitiesByIdToJson(RProperty.byId),
  }
}

export function clearEntities() {
  nextId = 1
  RModelIndexes = createRModelIndexes()
  REntityIndexes = createREntityIndexes()
  RPackageIndexes = createRPackageIndexes()
  REntityInheritanceIndexes = createREntityInheritanceIndexes()
  RDeclaredPropertyIndexes = createRDeclaredPropertyIndexes()
  RPropertyIndexes = createRPropertyIndexes()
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
  packageId: number | null = null
  fullName: string
  extendsEntityId: number | null = null

  constructor(init: REntityInit) {
    super()
    this.name = init.name
    this.fullName = init.fullName
    REntityIndexes.indexes.add(this)
  }

  get package(): RPackage | null {
    return this.packageId ? RPackage.byId.get(this.packageId) : null
  }

  set package(val: RPackage | null) {
    this.update(() => (this.packageId = val == null ? null : val.id))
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

  get declaredProperties() {
    return RDeclaredProperty.byEntityAndName.get(this.id)
  }

  get properties() {
    return RProperty.byEntityAndName.get(this.id)
  }

  get ancestors() {
    return REntityInheritance.byDescendant.get(this.id)
  }

  get descendants() {
    return REntityInheritance.byAncestor.get(this.id)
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
    this.fullName = init.fullName
    RPackageIndexes.indexes.add(this)
  }

  get package(): RPackage | null {
    return this.packageId ? RPackage.byId.get(this.packageId) : null
  }

  set package(val: RPackage | null) {
    this.update(() => (this.packageId = val == null ? null : val.id))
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
export class RDeclaredProperty extends RModelBase {
  entityId: number
  name: string
  propertyType: string
  optional: boolean

  constructor(init: RDeclaredPropertyInit) {
    super()
    this.entityId = init.entityId
    this.name = init.name
    this.propertyType = init.propertyType
    this.optional = init.optional
    RDeclaredPropertyIndexes.indexes.add(this)
  }

  get entity(): REntity {
    return REntity.byId.get(this.entityId)
  }

  static get byId() {
    return RDeclaredPropertyIndexes.byName.byId
  }

  static get byEntityAndName() {
    return RDeclaredPropertyIndexes.byName.byEntityAndName
  }
}

export interface RDeclaredPropertyInit {
  entityId: number
  name: string
  propertyType: string
  optional: boolean
}

function createRDeclaredPropertyIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RDeclaredProperty) => e.id),
    byEntityAndName: manyHashIndex(
      (e: RDeclaredProperty) => e.entityId,
      () => uniqueHashIndex((e: RDeclaredProperty) => e.name)
    ),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RDeclaredPropertyIndexes = createRDeclaredPropertyIndexes()

//--------------------------------------------------
export class RProperty extends RModelBase {
  entityId: number
  declaredPropertyId: number
  name: string

  constructor(init: RPropertyInit) {
    super()
    this.entityId = init.entityId
    this.declaredPropertyId = init.declaredPropertyId
    this.name = init.name
    RPropertyIndexes.indexes.add(this)
  }

  get entity(): REntity {
    return REntity.byId.get(this.entityId)
  }

  get property(): RDeclaredProperty {
    return RDeclaredProperty.byId.get(this.declaredPropertyId)
  }

  static get byId() {
    return RPropertyIndexes.byName.byId
  }

  static get byEntityAndName() {
    return RPropertyIndexes.byName.byEntityAndName
  }
}

export interface RPropertyInit {
  entityId: number
  declaredPropertyId: number
  name: string
}

function createRPropertyIndexes() {
  const byName = {
    byId: uniqueHashIndex((e: RProperty) => e.id),
    byEntityAndName: manyHashIndex(
      (e: RProperty) => e.entityId,
      () => uniqueHashIndex((e: RProperty) => e.name)
    ),
  }
  return {
    byName,
    indexes: indexes(Object.values(byName)),
  }
}

let RPropertyIndexes = createRPropertyIndexes()

//--------------------------------------------------
