// Hierarchical model

export interface HModel {
  root?: HPackage
}

export interface HPackage {
  type: "Package"
  name?: string | null
  entries?: Array<HPackageEntry>
}

export type HPackageEntry = HPackage | HEntity

export interface HEntity {
  type: "Entity"
  name: string
  extendsEntity: string | null
  properties: Array<HProperty>
  indexes: Array<HIndex>
}

export interface HProperty {
  name: string
  propertyType: string
  optional: boolean
}

export interface HIndex {
  name: string
  properties: Array<HIndexProperty>
}

export interface HIndexProperty {
  propertyName: string
  indexType: HIndexType
  withSortedKeys: boolean
  sortDirection: HIndexSortDirection
  nullPolicy: HIndexNullPolicy
}

export type HIndexType = "ManyHash" | "UniqueHash" | "Sort"

export type HIndexSortDirection = "Ascending" | "Descending"

export type HIndexNullPolicy = "IgnoreNull" | "NullFirst" | "NullLast"
