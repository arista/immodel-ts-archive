// Converts a hierarchical HModel to a relational RModel

import {HM, RM} from "../index"
import {notNull} from "../notNull"

export class HModelToRModel {
  HEntityByREntity = new Map<RM.REntity, HM.HEntity>()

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

    this.resolveExtends()
    this.generateInheritance()
    this.generateProperties()

    return ret
  }

  fromHPackage(src: HM.HPackage, parentFullName: string | null): RM.RPackage {
    const name = src.name == null ? "<root>" : src.name
    const fullName = this.toFullName(parentFullName, name)
    const init = {name, fullName}
    const ret = new RM.RPackage(init)

    if (src.entries != null) {
      for (const entry of src.entries) {
        switch (entry.type) {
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
            const unmatched: never = entry
            throw new Error("Unmatched")
        }
      }
    }

    return ret
  }

  fromHEntity(src: HM.HEntity, parentFullName: string | null): RM.REntity {
    const name = src.name
    const fullName = this.toFullName(parentFullName, name)
    const init = {name, fullName}
    const ret = new RM.REntity(init)

    for (const psrc of src.properties) {
      this.fromHProperty(psrc, ret)
    }

    this.HEntityByREntity.set(ret, src)
    return ret
  }

  fromHProperty(src: HM.HProperty, entity: RM.REntity): RM.RDeclaredProperty {
    if (entity.declaredProperties.has(src.name)) {
      // FIXME - better error reporting
      throw new Error(
        `Property ${src.name} is declared multiple times in entity ${entity.fullName}`
      )
    }

    const ret = new RM.RDeclaredProperty({
      entityId: entity.id,
      name: src.name,
      propertyType: src.propertyType,
      optional: src.optional,
    })

    return ret
  }

  toFullName(parentFullName: string | null, name: string | null): string {
    if (parentFullName == null || parentFullName === "<root>") {
      if (name == null) {
        return "<root>"
      } else {
        return name
      }
    } else {
      if (name == null) {
        throw new Error(`Assertion failed: unexpected null value`)
      } else {
        return `${parentFullName}.${name}`
      }
    }
  }

  resolveExtends() {
    for (const fullName of RM.REntity.byFullName.sortedKeys.all) {
      const entity = RM.REntity.byFullName.get(fullName)
      const src = notNull(this.HEntityByREntity.get(entity))
      if (src.extendsEntity != null) {
        const extendsEntity = this.resolveEntityName(
          entity.package,
          src.extendsEntity
        )
        if (extendsEntity == null) {
          // FIXME - better error
          throw new Error(`Cannot resolve ${src.extendsEntity}`)
        }
        entity.extendsEntity = extendsEntity
      }
    }
  }

  resolveEntityName(p: RM.RPackage | null, name: string): RM.REntity | null {
    // First search the package
    if (p != null && name.indexOf(".") < 0) {
      const ret = p.entities.tryGet(name)
      if (ret != null) {
        return ret
      }
    }

    // Then search for full names
    const ret = RM.REntity.byFullName.tryGet(name)
    return ret
  }

  generateInheritance() {
    for (const fullName of RM.REntity.byFullName.sortedKeys.all) {
      const entity = RM.REntity.byFullName.get(fullName)
      this.generateInheritanceForEntity(entity)
    }
  }

  generateInheritanceForEntity(e: RM.REntity) {
    let distance = 0
    const descendant = e
    let ancestor: RM.REntity | null = descendant
    while (ancestor != null) {
      new RM.REntityInheritance({
        ancestorId: ancestor.id,
        descendantId: descendant.id,
        distance,
      })
      ancestor = ancestor.extendsEntity
      if (ancestor == e) {
        // fIXME - better error handling
        throw new Error(
          `Entity ${e.fullName} directly or indirectly extends itself`
        )
      }
      distance++
    }
  }

  // Generates the full property list for each Entity from its
  // declared properties, taking inheritance into account
  generateProperties() {
    for (const fullName of RM.REntity.byFullName.sortedKeys.all) {
      const entity = RM.REntity.byFullName.get(fullName)
      this.generatePropertiesForEntity(entity)
    }
  }

  generatePropertiesForEntity(e: RM.REntity) {
    for (const ancestor of e.ancestors.all) {
      const declaredProperties = ancestor.ancestor.declaredProperties
      for (const name of declaredProperties.sortedKeys.all) {
        const dp = declaredProperties.get(name)

        if (e.properties.has(name)) {
          const dp2 = e.declaredProperties.get(name)
          // fIXME - better error handling
          throw new Error(
            `Entity ${e.fullName} contains property ${name} multiple times in its inheritance chain (from ${dp2.entity.name} and ${dp.entity.name}`
          )
        }

        const p = new RM.RProperty({
          entityId: e.id,
          declaredPropertyId: dp.id,
          name,
        })
      }
    }
  }
}
