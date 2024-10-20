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
            if (entry.name != null && ret.members.hasKey(entry.name)) {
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
            if (entry.name != null && ret.members.hasKey(entry.name)) {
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
    if (entity.declaredMembers.hasKey(src.name)) {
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
    for (const entity of RM.REntity.byFullName.sortedValues) {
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
    for (const entity of RM.REntity.byFullName.sortedValues) {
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
    for (const entity of RM.REntity.byFullName.sortedValues) {
      this.generateMembersForEntity(entity)
    }
  }

  generateMembersForEntity(e: RM.REntity) {
    for (const ancestor of e.ancestors) {
      const declaredMembers = ancestor.ancestor.declaredMembers
      for (const name of declaredMembers.sortedKeys) {
        const dm = declaredMembers.get(name)

        if (e.members.hasKey(name)) {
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
    for (const entity of RM.REntity.byFullName.sortedValues) {
      const hentity = notNull(this.HEntityByREntity.get(entity))
      this.generateIndexesForEntity(hentity, entity)
    }
  }

  generateIndexesForEntity(src: HM.HEntity, e: RM.REntity) {
    for (const hindex of src.indexes) {
      this.generateIndexForEntity(e, hindex)
    }
  }

  generateIndexForEntity(e: RM.REntity, hindex: HM.HIndex): RM.RIndex {
    const errorName = `index ${e.fullName}.${hindex.name}`
    const rindex = this.generateIndexFromIndexProperties(
      e,
      hindex.properties,
      errorName
    )
    this.addIndexToEntity(e, rindex, hindex.name)
    return rindex
  }

  addIndexToEntity(e: RM.REntity, rindex: RM.RIndex, name: string) {
    // Make sure there isn't already another member with the same name
    if (e.declaredClassMembers.hasKey(name)) {
      // FIXME - better error message
      throw new Error(
        `Entity ${e.name} defines multiple class members named ${name}`
      )
    }
    const dm = new RM.RDeclaredClassMember({
      entityId: e.id,
      name,
      indexId: rindex.id,
    })
  }

  generateIndexFromIndexProperties(
    e: RM.REntity,
    hprops: Array<HM.HIndexProperty>,
    indexErrorName: string
  ): RM.RIndex {
    const rindex = new RM.RIndex({})
    let ord: number = 0
    let prevLevel: RM.RIndexLevel | null = null
    let levelOrd: number = 0
    let levelPropOrd: number = 0
    for (const hprop of hprops) {
      const propName = hprop.propertyName
      const propMember = this.getEntityPropertyMember(e, propName)
      if (propMember == null) {
        // FIXME - better error
        throw new Error(
          `${indexErrorName} references nonexistent property ${propName}`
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
              `Property ${propName} of ${indexErrorName} requires a ManyHash index, which may not follow a UniqueHashIndex or a SortIndex`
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
              `Property ${propName} of ${indexErrorName} requires a UniqueHash index, which may not follow a UniqueHash index or a Sort index`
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
              `Property ${propName} of ${indexErrorName} requires a Sort index, which may not follow a UniqueHash index`
            )
          }
          break
      }

      // FIXME - add final uniqueifying property if necessary
    }

    // cannot end empty
    if (prevLevel == null) {
      // FIXME - better error message
      throw new Error(`${indexErrorName} must specify at least one property`)
    }
    // cannot end with ManyHash
    else if (prevLevel.indexType === "ManyHash") {
      // FIXME - better error message
      throw new Error(
        `${indexErrorName} must end with either a UniqueHash index or a Sort index`
      )
    }

    return rindex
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
    for (const entity of RM.REntity.byFullName.sortedValues) {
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
    // Find the other entity
    const otherEntity = this.resolveEntityName(e.package, src.otherEntity)
    if (otherEntity == null) {
      // FIXME - better error
      throw new Error(
        `Relationship ${e.fullName}.${src.name} cannot resolve ${src.otherEntity}`
      )
    }

    // Find the other key
    const otherKeyProperty = this.getEntityPropertyMember(
      otherEntity,
      src.otherKey
    )
    if (otherKeyProperty == null) {
      // FIXME - better error
      throw new Error(
        `Relationship ${e.fullName}.${src.name} cannot find other key ${otherEntity.fullName}.${src.otherKey}`
      )
    }

    // Find ourKey
    const ourKeyProperty = this.getEntityPropertyMember(e, src.ourKey)
    if (ourKeyProperty == null) {
      // FIXME - better error
      throw new Error(
        `Relationship ${e.fullName}.${src.name} cannot find our key ${e.fullName}.${src.ourKey}`
      )
    }

    // FIXME - make sure both sides of the relationship declare the same property type

    const targetMember =
      src.relationshipType === "belongs-to" ? ourKeyProperty : otherKeyProperty
    const targetProperty: RM.RProperty = notNull(targetMember.member.property)
    // has-one and has-many default to dependent-destroy, belongs-to
    // defaults to dependent-ignore
    let dependentPolicy: RM.RRelationshipDependentPolicy =
      src.relationshipType === "belongs-to" ? "ignore" : "destroy"
    if (src.dependentPolicy != null) {
      dependentPolicy = src.dependentPolicy
//      dependentPolicy = targetProperty.optional ? "nullify" : "destroy"
    } else if (src.dependentPolicy === "nullify") {
      // FIXME - better error message
      
      // Make sure the appropriate property is declared as optional
      // FIXME - implement this
    }

    // FIXME - make sure dependent "nullify" is only allowed if the appropriate key is nullable (ourKey for belongs-to, otherKey for has-one or has-many)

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

    // See if there is already an index defined that matches what
    // would be needed by this relationship
    let index = this.findMatchingIndex(
      otherEntity,
      src.otherKey,
      src.relationshipType,
      src.indexProperties
    )
    // Otherwise create a new index
    if (index == null) {
      index = this.createRelationshipIndex(e, otherEntity, src)
    }

    // Create the relationship
    const relationship = new RM.RRelationship({
      relationshipType: src.relationshipType,
      dependentPolicy,
      optional: src.optional,
      otherEntity,
      otherKeyProperty,
      ourKeyProperty,
      indexId: index.id,
    })
    this.addRelationshipToEntity(e, relationship, src.name)
  }

  addRelationshipToEntity(
    e: RM.REntity,
    rrelationship: RM.RRelationship,
    name: string
  ) {
    // Make sure there isn't already another member with the same name
    if (e.declaredMembers.hasKey(name)) {
      // FIXME - better error message
      throw new Error(`Entity ${e.name} defines multiple members named ${name}`)
    }
    const dm = new RM.RDeclaredMember({
      entityId: e.id,
      name,
      relationshipId: rrelationship.id,
    })
  }

  findMatchingIndex(
    otherEntity: RM.REntity,
    otherKey: string,
    relationshipType: HM.HRelationshipType,
    props: Array<HM.HIndexProperty>
  ): RM.RIndex | null {
    // Go through all of the entity's indexes that have already been
    // defined
    for (const classMember of otherEntity.classMembers.values) {
      if (classMember.classMember.index != null) {
        // See if the index matches
        const index = classMember.classMember.index
        if (
          this.doesIndexMatchRelationship(
            index,
            otherKey,
            relationshipType,
            props
          )
        ) {
          return index
        }
      }
    }
    return null
  }

  doesIndexMatchRelationship(
    index: RM.RIndex,
    otherKey: string,
    relationshipType: HM.HRelationshipType,
    props: Array<HM.HIndexProperty>
  ): boolean {
    const indexProperties = index.properties.toArray()
    if (indexProperties.length === 0) {
      return false
    }

    // Check that the required join property matches the existing
    // index's first property
    const firstProperty = indexProperties[0]
    if (
      !this.doesIndexFirstPropertyMatchRelationshipJoinProperty(
        firstProperty,
        otherKey,
        relationshipType
      )
    ) {
      return false
    }

    // Check the additional properties
    for (let i = 0; i < props.length; i++) {
      const prop = props[i]
      if (i + 1 >= indexProperties.length) {
        return false
      }
      const indexProperty = indexProperties[i + 1]
      if (
        !this.doesIndexPropertyMatchRelationshipProperty(indexProperty, prop)
      ) {
        return false
      }
    }

    return true
  }

  doesIndexFirstPropertyMatchRelationshipJoinProperty(
    firstProperty: RM.RIndexProperty,
    otherKey: string,
    relationshipType: HM.HRelationshipType
  ): boolean {
    // It must match the property
    if (firstProperty.propertyMember.name !== otherKey) {
      return false
    }

    // It must match the relationship type
    if (
      (relationshipType === "has-many" &&
        firstProperty.indexType !== "ManyHash") ||
      ((relationshipType === "has-one" || relationshipType === "belongs-to") &&
        firstProperty.indexType !== "UniqueHash")
    ) {
      return false
    }

    // That's all it has to match.  The existing index's null policy
    // and sorted keys don't matter

    return true
  }

  doesIndexPropertyMatchRelationshipProperty(
    indexProperty: RM.RIndexProperty,
    prop: HM.HIndexProperty
  ): boolean {
    // Must match by property, index type, and null policy
    if (
      indexProperty.propertyMember.name !== prop.propertyName ||
      indexProperty.indexType !== prop.indexType ||
      indexProperty.nullPolicy !== prop.nullPolicy
    ) {
      return false
    }

    // If it requires sorted keys, make sure that's present.  It's
    // ok though if the existing index supports sorted keys even
    // though it's not required
    if (prop.withSortedKeys && !indexProperty.withSortedKeys) {
      return false
    }

    // If it's a sort index, or it does require sorted keys, then
    // the sort direction must match
    if (
      (prop.indexType === "Sort" || prop.withSortedKeys) &&
      prop.sortDirection !== indexProperty.sortDirection
    ) {
      return false
    }

    return true
  }

  createRelationshipIndex(
    ourEntity: RM.REntity,
    otherEntity: RM.REntity,
    src: HM.HRelationship
  ): RM.RIndex {
    let indexType!: HM.HIndexType
    switch (src.relationshipType) {
      case "has-many":
        indexType = "ManyHash"
        break
      case "has-one":
      case "belongs-to":
        indexType = "UniqueHash"
        break
    }

    // Set up the first index property, handling the relationship's
    // "join"
    const firstProperty: HM.HIndexProperty = {
      propertyName: src.otherKey,
      indexType,
      withSortedKeys: false,
      sortDirection: "Ascending",
      nullPolicy: "IgnoreNull",
    }

    // Add the remaining properties
    const indexProperties = [firstProperty, ...src.indexProperties]

    // Create an index from these properties
    const errorName = `relationship ${ourEntity.fullName}.${src.name}`
    const rindex = this.generateIndexFromIndexProperties(
      otherEntity,
      indexProperties,
      errorName
    )

    // Create a name for the index
    // FIXME - add a uniquifying number
    const relationshipName = `__relationship_${ourEntity.name}_${src.name}`
    this.addIndexToEntity(otherEntity, rindex, relationshipName)

    return rindex
  }

  generateClassMembers() {
    for (const entity of RM.REntity.byFullName.sortedValues) {
      this.generateClassMembersForEntity(entity)
    }
  }

  generateClassMembersForEntity(e: RM.REntity) {
    for (const ancestor of e.ancestors) {
      const declaredClassMembers = ancestor.ancestor.declaredClassMembers
      for (const name of declaredClassMembers.sortedKeys) {
        const dm = declaredClassMembers.get(name)

        if (e.classMembers.hasKey(name)) {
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
