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
    this.generateMembers()
    this.generateIndexes()
    this.generateClassMembers()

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

  fromHProperty(src: HM.HProperty, entity: RM.REntity) {
    if (entity.declaredMembers.has(src.name)) {
      // FIXME - better error reporting
      throw new Error(
        `Member ${src.name} is declared multiple times in entity ${entity.fullName}`
      )
    }

    const p = new RM.RProperty({
      propertyType: src.propertyType,
      optional: src.optional,
    })

    const dm = new RM.RDeclaredMember({
      entityId: entity.id,
      name: src.name,
      propertyId: p.id,
    })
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

  // Generates the full member list for each Entity from its declared
  // members, taking inheritance into account
  generateMembers() {
    for (const fullName of RM.REntity.byFullName.sortedKeys.all) {
      const entity = RM.REntity.byFullName.get(fullName)
      this.generateMembersForEntity(entity)
    }
  }

  generateMembersForEntity(e: RM.REntity) {
    for (const ancestor of e.ancestors.all) {
      const declaredMembers = ancestor.ancestor.declaredMembers
      for (const name of declaredMembers.sortedKeys.all) {
        const dm = declaredMembers.get(name)

        if (e.members.has(name)) {
          const dm2 = e.declaredMembers.get(name)
          // fIXME - better error handling
          throw new Error(
            `Entity ${e.fullName} contains member ${name} multiple times in its inheritance chain (from ${dm2.entity.name} and ${dm.entity.name}`
          )
        }

        const p = new RM.RMember({
          entityId: e.id,
          name,
          declaredMemberId: dm.id,
        })
      }
    }
  }

  generateIndexes() {
    for (const fullName of RM.REntity.byFullName.sortedKeys.all) {
      const entity = RM.REntity.byFullName.get(fullName)
      const hentity = notNull(this.HEntityByREntity.get(entity))
      this.generateIndexesForEntity(hentity, entity)
    }
  }

  generateIndexesForEntity(src: HM.HEntity, e: RM.REntity) {
    for (const hindex of src.indexes) {
      const rindex = new RM.RIndex({})
      let ord: number = 0
      for (const hprop of hindex.properties) {
        const propName = hprop.propertyName
        const propMember = this.getEntityPropertyMember(e, propName)
        if (propMember == null) {
          // FIXME - better error
          throw new Error(
            `Index ${src.name}.${hindex.name} references nonexistent property ${propName}`
          )
        }
        const iprop = new RM.RIndexProperty({
          indexId: rindex.id,
          ord,
          propertyMemberId: propMember.id,
          indexType: hprop.indexType,
          withSortedKeys: hprop.withSortedKeys,
          sortDirection: hprop.sortDirection,
          nullPolicy: hprop.nullPolicy,
        })
        ord++
      }

      // FIXME - check the index properties for the rules
      //   all sort properties must be at the end
      //   uniq hash must be the last property

      // FIXME - add uniqueifying property if necessary

      if (e.declaredClassMembers.has(hindex.name)) {
        // FIXME - better error message
        throw new Error(
          `Entity ${e.name} defines multiple class members named ${hindex.name}`
        )
      }

      const dm = new RM.RDeclaredClassMember({
        entityId: e.id,
        name: hindex.name,
        indexId: rindex.id,
      })
    }
  }

  getEntityPropertyMember(entity: RM.REntity, name: string): RM.RMember | null {
    const member = entity.members.tryGet(name)
    if (member == null) {
      return null
    }
    if (member.member.property == null) {
      return null
    }
    return member
  }

  generateClassMembers() {
    for (const fullName of RM.REntity.byFullName.sortedKeys.all) {
      const entity = RM.REntity.byFullName.get(fullName)
      this.generateClassMembersForEntity(entity)
    }
  }

  generateClassMembersForEntity(e: RM.REntity) {
    for (const ancestor of e.ancestors.all) {
      const declaredClassMembers = ancestor.ancestor.declaredClassMembers
      for (const name of declaredClassMembers.sortedKeys.all) {
        const dm = declaredClassMembers.get(name)

        if (e.classMembers.has(name)) {
          const dm2 = e.declaredClassMembers.get(name)
          // fIXME - better error handling
          throw new Error(
            `Entity ${e.fullName} contains member ${name} multiple times in its inheritance chain (from ${dm2.entity.name} and ${dm.entity.name}`
          )
        }

        const p = new RM.RClassMember({
          entityId: e.id,
          name,
          declaredClassMemberId: dm.id,
        })
      }
    }
  }
}
