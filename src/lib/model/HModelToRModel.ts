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
    if (src.root != null) {
      const root = this.fromHPackage(src.root)
      ret.rootPackage = root
    }
    return ret
  }

  fromHPackage(src: HM.HPackage): RM.RPackage {
    const init = {
      name: (src.name == null) ? "<root>" : src.name,
    }
    const ret = new RM.RPackage(init)

    if (src.entries != null) {
      for(const entry of src.entries) {
        switch(entry.type) {
        case "Package": {
          const e = this.fromHPackage(entry)
          e.package = ret
          break
        }
        case "Entity": {
          const e = this.fromHEntity(entry)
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

  fromHEntity(src: HM.HEntity): RM.REntity {
    const init = {
      name: src.name,
    }
    const ret = new RM.REntity(init)

    this.HEntityByREntity.set(ret, src)
    return ret
  }
}
