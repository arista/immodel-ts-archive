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
    this.generateRelationships()
    this.generateClassMembers()

    return ret
  }

  fromHPackage(src: HM.HPackage, parent: RM.RPackage | null): RM.RPackage {
    const name = src.name == null ? "<root>" : src.name
    // FIXME - test that the name isn't already PackageMember of the parent
    const parentFullName = parent == null ? null : parent.fullName
    const parentPackageId = parent == null ? null : parent.id
    const fullName = this.toFullName(parentFullName, name)
    const init = {name, fullName, packageId: parentPackageId}
    const ret = new RM.RPackage(init)

    if (src.entries != null) {
      for (const entry of src.entries) {
        switch (entry.type) {
          case "Package": {
            if (entry.name != null && ret.members.has(entry.name)) {
              // FIXME - better error reporting
              throw new Error(
                `${entry.name} is defined multiple times in package ${ret.fullName}`
              )
            }
            const e = this.fromHPackage(entry, ret)
            new RM.RPackageMember({
              name: e.name,
              parentPackageId: ret.id,
              fullName: e.fullName,
              packageId: e.id,
              entityId: null,
            })
            break
          }
          case "Entity": {
            if (entry.name != null && ret.members.has(entry.name)) {
              // FIXME - better error reporting
              throw new Error(
                `${entry.name} is defined multiple times in package ${ret.fullName}`
              )
            }
            const e = this.fromHEntity(entry, ret)
            new RM.RPackageMember({
              name: e.name,
              parentPackageId: ret.id,
              fullName: e.fullName,
              packageId: null,
              entityId: e.id,
            })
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

  fromHEntity(src: HM.HEntity, parent: RM.RPackage): RM.REntity {
    const name = src.name
    // FIXME - test that the name isn't already PackageMember of the parent
    const fullName = this.toFullName(parent.fullName, name)
    const init = {name, fullName, packageId: parent.id}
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
      this.generateIndexForEntity(e, hindex)
    }
  }

  generateIndexForEntity(e: RM.REntity, hindex: HM.HIndex) {
    const rindex = new RM.RIndex({})
    let ord: number = 0
    let prevLevel: RM.RIndexLevel | null = null
    let levelOrd: number = 0
    let levelPropOrd: number = 0
    for (const hprop of hindex.properties) {
      const propName = hprop.propertyName
      const propMember = this.getEntityPropertyMember(e, propName)
      if (propMember == null) {
        // FIXME - better error
        throw new Error(
          `Index ${e.fullName}.${hindex.name} references nonexistent property ${propName}`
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

      switch (hprop.indexType) {
        case "ManyHash":
          if (prevLevel == null || prevLevel.indexType === "ManyHash") {
            const level = new RM.RIndexLevel({
              indexId: rindex.id,
              ord: levelOrd,
              indexType: hprop.indexType,
            })
            const lprop = new RM.RIndexLevelProperty({
              indexLevelId: level.id,
              indexPropertyId: iprop.id,
              ord: levelPropOrd++,
            })
            prevLevel = level
            levelOrd++
            levelPropOrd = 0
          } else {
            // FIXME - better error message
            throw new Error(
              `Property ${propName} of index ${e.fullName}.${hindex.name} requires a ManyHash index, which may not follow a UniqueHashIndex or a SortIndex`
            )
          }
          break

        case "UniqueHash":
          if (prevLevel == null || prevLevel.indexType === "ManyHash") {
            const level = new RM.RIndexLevel({
              indexId: rindex.id,
              ord: levelOrd,
              indexType: hprop.indexType,
            })
            const lprop = new RM.RIndexLevelProperty({
              indexLevelId: level.id,
              indexPropertyId: iprop.id,
              ord: levelPropOrd,
            })
            prevLevel = level
            levelOrd++
            levelPropOrd = 0
          } else {
            // FIXME - better error message
            throw new Error(
              `Property ${propName} of index ${e.fullName}.${hindex.name} requires a UniqueHash index, which may not follow a UniqueHash index or a Sort index`
            )
          }
          break

        case "Sort":
          if (prevLevel == null || prevLevel.indexType === "ManyHash") {
            const level = new RM.RIndexLevel({
              indexId: rindex.id,
              ord: levelOrd,
              indexType: hprop.indexType,
            })
            const lprop = new RM.RIndexLevelProperty({
              indexLevelId: level.id,
              indexPropertyId: iprop.id,
              ord: levelPropOrd,
            })
            prevLevel = level
            levelOrd++
            levelPropOrd = 0
          } else if (prevLevel.indexType === "Sort") {
            const lprop = new RM.RIndexLevelProperty({
              indexLevelId: prevLevel.id,
              indexPropertyId: iprop.id,
              ord: levelPropOrd++,
            })
          } else {
            // FIXME - better error message
            throw new Error(
              `Property ${propName} of index ${e.fullName}.${hindex.name} requires a Sort index, which may not follow a UniqueHash index`
            )
          }

          break
      }

      // FIXME - add final uniqueifying property if necessary
    }

    // cannot end empty
    if (prevLevel == null) {
      // FIXME - better error message
      throw new Error(
        `Index ${e.fullName}.${hindex.name} must specify at least one property`
      )
    }
    // cannot end with ManyHash
    else if (prevLevel.indexType === "ManyHash") {
      // FIXME - better error message
      throw new Error(
        `Index ${e.fullName}.${hindex.name} must end with either a UniqueHash index or a Sort index`
      )
    }

    // Make sure there isn't already another member with the same name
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

  generateRelationships() {
    for (const fullName of RM.REntity.byFullName.sortedKeys.all) {
      const entity = RM.REntity.byFullName.get(fullName)
      const hentity = notNull(this.HEntityByREntity.get(entity))
      this.generateRelationshipsForEntity(hentity, entity)
    }
  }

  generateRelationshipsForEntity(src: HM.HEntity, e: RM.REntity) {
    for (const hrel of src.relationships) {
      this.generateRelationshipForEntity(e, hrel)
    }
  }

  generateRelationshipForEntity(e: RM.REntity, src: HM.HRelationship) {
    // Find the foreign entity
    const foreignEntity = this.resolveEntityName(e.package, src.foreignEntity)
    if (foreignEntity == null) {
      // FIXME - better error
      throw new Error(
        `Relationship ${e.fullName}.${src.name} cannot resolve ${src.foreignEntity}`
      )
    }

    // Find the foreign key
    const foreignKeyProperty = this.getEntityPropertyMember(
      foreignEntity,
      src.foreignKey
    )
    if (foreignKeyProperty == null) {
      // FIXME - better error
      throw new Error(
        `Relationship ${e.fullName}.${src.name} cannot find foreign key ${foreignEntity.fullName}.${src.foreignKey}`
      )
    }

    // Find the primaryKey
    const primaryKeyProperty = this.getEntityPropertyMember(e, src.primaryKey)
    if (primaryKeyProperty == null) {
      // FIXME - better error
      throw new Error(
        `Relationship ${e.fullName}.${src.name} cannot find primary key ${e.fullName}.${src.primaryKey}`
      )
    }

    // Validate the optional property
    if (
      src.optional &&
      !(
        src.relationshipType === "has-one" ||
        src.relationshipType === "belongs-to"
      )
    ) {
      // FIXME - better error
      throw new Error(
        `Relationship ${e.fullName}.${src.name} is marked as optional ("?"), which is only available for "has-one" and "belongs-to" properties`
      )
    }

    // FIXME - search for an existing index
    // FIXME - create new index if necessary
    // FIXME - create the relationship
  }

  findMatchingIndex(foreignEntity: RM.REntity, foreignKey: string, relationshipType: HM.HRelationshipType, props: Array<HM.HIndexProperty>):RM.RIndex|null {
    for(const classMember of foreignEntity.classMembers.values) {
      if (classMember.classMember.index != null) {
        const index = classMember.classMember.index
        // FIXME - implement this

        // Check the first property
        const firstProp = index.properties.first
      }
    }
    return null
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
