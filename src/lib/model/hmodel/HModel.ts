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
}
