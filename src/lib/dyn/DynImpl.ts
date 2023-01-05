import {RM} from "@lib/index"

export interface DynDb {
  entities: DynDbPackage
}

export type DynDbPackage = {[name: string]: DynDbPackageEntry}

export type DynDbPackageEntry = DynDbPackage | DynDbEntityType

export interface DynDbEntityTypeBase {
  create(init: DynDbEntityInit): DynDbEntity
}

export type DynDbEntityTypeMembers = {[name: string]: any}

export type DynDbEntityType = DynDbEntityTypeBase & DynDbEntityTypeMembers

export type DynDbEntityInit = {[name: string]: any}

export interface DynDbEntityBase {
}

export type DynDbEntityMembers = {[name: string]: any}

export type DynDbEntity = DynDbEntityBase & DynDbEntityMembers

export class DynImpl {
  db: DynDb

  constructor(public model: RM.RModel) {
    this.db = {
      entities: {},
    }
  }

  generate() {
    const rootPackage = this.model.rootPackage
    if (rootPackage != null) {
      this.generatePackage(rootPackage, this.db.entities)
    }
  }

  generatePackage(src: RM.RPackage, dest: DynDbPackage) {
    for(const childPackageSrc of src.packages.values) {
      const childPackage:DynDbPackage = {}
      dest[childPackageSrc.name] = childPackage
      this.generatePackage(childPackageSrc, childPackage)
    }

    for(const entitySrc of src.entities.values) {
      this.generateEntity(entitySrc, dest)
    }
  }

  generateEntity(src: RM.REntity, dest: DynDbPackage) {
    // FIXME - implement this
  }
}
