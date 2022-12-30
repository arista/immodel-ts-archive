// Converts a hierarchical HModel to a relational RModel

import {HM, RM} from "../index"

export class HModelToRModel {
  HEntityByREntity = new Map<RM.REntity,HM.HEntity>()
  
  private constructor() {}

  static convertHModelToRModel(src: HM.HModel): RM.RModel {
    const c = new HModelToRModel()
    const ret = c.fromHModel(src)
    return ret
  }

  fromHModel(src: HM.HModel): RM.RModel {
    const ret = new RM.RModel({})

    // Generate the initial structure of packages and entities
    if (src.root != null) {
      const root = this.fromHPackage(src.root, null)
      ret.rootPackage = root
    }

    return ret
  }

  fromHPackage(src: HM.HPackage, parentFullName:string|null): RM.RPackage {
    const name = (src.name == null) ? "<root>" : src.name
    const fullName = toFullName(parentFullName, name)
    const init = { name, fullName }
    const ret = new RM.RPackage(init)

    if (src.entries != null) {
      for(const entry of src.entries) {
        switch(entry.type) {
        case "Package": {
          const e = this.fromHPackage(entry, fullName)
          e.package = ret
          break
        }
        case "Entity": {
          const e = this.fromHEntity(entry, fullName)
          e.package = ret
          break
        }
        default:
          const unmatched:never = entry
          throw new Error("Unmatched")
        }
      }
    }

    return ret
  }

  fromHEntity(src: HM.HEntity, parentFullName:string|null): RM.REntity {
    const name = src.name
    const fullName = toFullName(parentFullName, name)
    const init = { name, fullName }
    const ret = new RM.REntity(init)

    this.HEntityByREntity.set(ret, src)
    return ret
  }
}

function toFullName(parentFullName: string|null, name: string|null):string {
  if (parentFullName == null || parentFullName === "<root>") {
    if (name == null) {
      return "<root>"
    }
    else {
      return name
    }
  }
  else {
    if (name == null) {
      throw new Error(`Assertion failed: unexpected null value`)
    }
    else {
      return `${parentFullName}.${name}`
    }
  }
}

