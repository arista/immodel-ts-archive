import * as HM from "./HModel"
import * as TS from "./TSModel"

export class TSModelBuilder {
  model = new TS.Model()

  constructor(public src: HM.Model) {}

  static build(src: HM.Model): TS.Model {
    return new TSModelBuilder(src).build()
  }

  build(): TS.Model {
    this.buildEntitySourceFiles()
    this.buildDomainIndexSourceFiles()
    this.buildDomainEntitiesSourceFiles()
    this.buildModelIndexFile()
    this.buildModelSourceFile()
    return this.model
  }

  buildEntitySourceFiles() {
    for (const entity of this.src.allEntities) {
      this.buildEntitySourceFile(entity)
    }
  }

  // Returns the import source file for the given entity relative to
  // the given file
  entityImportSource(entity: HM.Entity, file: string): string {
    const entityParts = ["entities", ...entity.fullName.split(".")]
    return this.entityImportSourceFromParts(entityParts, file)
  }

  entityImportSourceFromParts(
    sourceParts: Array<string>,
    file: string
  ): string {
    const fileParts = file.split("/")
    const fileDirParts = fileParts.slice(0, fileParts.length - 1)

    // See how many parts are in common
    let i = 0
    while (
      i < fileDirParts.length &&
      i < sourceParts.length &&
      fileDirParts[i] === sourceParts[i]
    ) {
      i++
    }

    // Add enough ".." or "." to get to the common root
    const refParts = []
    for (let j = 0; j < fileDirParts.length - i; j++) {
      refParts.push("..")
    }
    if (refParts.length === 0) {
      refParts.push(".")
    }

    // Now proceed down from the common root
    for (let j = i; j < sourceParts.length; j++) {
      refParts.push(sourceParts[j])
    }

    return refParts.join("/")
  }

  fullNameToParts(fullName: string | null): Array<string> {
    return fullName == null ? [] : fullName.split(".")
  }

  buildEntitySourceFile(entity: HM.Entity) {
    const imports = new TS.SourceFileImports()
    const file = `entities/${this.fullNameToParts(entity.fullName).join(
      "/"
    )}.ts`
    const entityClassName = `${entity.simpleName}`
    const entityClassFullName = `${entity.fullName}`
    let entityClassExtends: string | null = null
    let entityClassExtendsFullName: string | null = null
    const createPropsName = `${entityClassName}CreateProps`
    let createPropsExtends: string | null = null
    const entitiesClassName = `${entityClassName}Entities`
    const runtimeImport = imports.importFromSource(
      "@immodel/runtime",
      "*",
      "IRT"
    )
    const modelImportSource = this.entityImportSourceFromParts(["Model"], file)
    const modelImport = imports.importFromSource(modelImportSource, "Model")

    const extendsEntity = entity.extendsEntity
    if (extendsEntity != null) {
      const extendsEntityName = extendsEntity.simpleName
      const importSource = this.entityImportSource(extendsEntity, file)
      const entityClassExtendsName = `${extendsEntityName}`
      entityClassExtends = imports.importFromSource(
        importSource,
        entityClassExtendsName
      )
      const createPropsExtendsName = `${extendsEntityName}CreateProps`
      createPropsExtends = imports.importFromSource(
        importSource,
        createPropsExtendsName
      )
      entityClassExtendsFullName = extendsEntity.fullName
    }

    const ret = new TS.EntitySourceFile({
      imports,
      file,
      runtimeImport,
      modelImport,
      entityClassName,
      entityClassFullName,
      entityClassExtends,
      entityClassExtendsFullName,
      entitiesClassName,
      createPropsName,
      createPropsExtends,
    })

    // Add the properties
    for (const property of entity.propertyMembers) {
      this.buildProperty(property.property, entity, ret)
    }

    // Add the relationships
    for (const relationship of entity.relationshipMembers) {
      this.buildRelationship(
        relationship.relationship,
        entity,
        ret,
        imports,
        file
      )
    }

    // Add the indexes
    for (const ix of entity.declaredIndexClassMembers) {
      this.buildEntityIndex(ix.name, ix.index, entity, ret)
    }

    this.model.sourceFiles.push(ret)
  }

  buildProperty(
    property: HM.PropertyDeclaredMember,
    entity: HM.Entity,
    dest: TS.EntitySourceFile
  ) {
    const {name, type, requirement} = property.property
    const memberVariableName = `_p_${name}`
    const dependentIndexes: Array<TS.EntityPropertyDependentIndex> = []
    const isOverride = property.entity !== entity
    let toKeyFunction: string | null = null
    for (const di of property.dependentIndexes) {
      const indexFullName = `${di.entity.fullName}.${di.name}`
      const toKeyFunction = `${di.entity.simpleName}Index${this.capitalize(
        di.name
      )}ToKey`
      dependentIndexes.push(
        new TS.EntityPropertyDependentIndex({
          indexFullName,
          toKeyFunction,
        })
      )
    }
    const tsprop = new TS.EntityProperty({
      name,
      memberVariableName,
      type,
      requirement,
      dependentIndexes,
      isOverride,
    })
    dest.allProperties.push(tsprop)
    if (!isOverride) {
      dest.declaredProperties.push(tsprop)
    }
  }

  buildRelationship(
    relationship: HM.RelationshipDeclaredMember,
    entity: HM.Entity,
    dest: TS.EntitySourceFile,
    imports: TS.SourceFileImports,
    file: string
  ) {
    const {name, optional, otherEntity} = relationship.relationship
    const isInherited = relationship.entity !== entity
    if (isInherited) {
      const tsrel = new TS.EntityInheritedRelationship({
        name,
      })
      dest.allRelationships.push(tsrel)
    } else {
      const relationshipType = relationship.relationship.relationshipType
      const otherEntityFullName = otherEntity.fullName
      const otherIndexName = relationship.relationship.index.name
      const otherIndex = relationship.relationship.index.index.index
      if (!(otherIndex instanceof HM.MappedIndex)) {
        throw new Error(`Unexpected index type for ${entity.fullName}.${relationship.name}`)
      }
      const otherProperty = otherIndex.property.property.property
      const otherPropName = otherProperty.name
      const otherPropNullable = otherProperty.requirement == "nullable"
      const ourPropName = relationship.relationship.ourKey.name
      const importSource = this.entityImportSource(otherEntity, file)
      if (relationship.relationship.relationshipType === "has-many") {
        const indexValueTypeName = `${
          otherEntity.simpleName
        }Index${this.capitalize(otherIndexName)}Value`
        const indexValueType = imports.importFromSource(
          importSource,
          indexValueTypeName
        )
        const tsrel = new TS.EntityDeclaredRelationship({
          name,
          relationshipType,
          indexValueType,
          otherEntityFullName,
          otherIndexName,
          otherPropName,
          otherPropNullable,
          ourPropName,
          optional,
        })
        dest.allRelationships.push(tsrel)
        dest.declaredRelationships.push(tsrel)
      } else {
        const indexValueTypeName = `${otherEntity.simpleName}`
        const indexValueType = imports.importFromSource(
          importSource,
          indexValueTypeName
        )
        const tsrel = new TS.EntityDeclaredRelationship({
          name,
          relationshipType,
          indexValueType,
          otherEntityFullName,
          otherIndexName,
          otherPropName,
          otherPropNullable,
          ourPropName,
          optional,
        })
        dest.allRelationships.push(tsrel)
        dest.declaredRelationships.push(tsrel)
      }
    }
  }

  buildEntityIndex(
    name: string,
    index: HM.Index,
    entity: HM.Entity,
    dest: TS.EntitySourceFile
  ) {
    const namePrefix = `${entity.simpleName}Index`
    const ix = this.createEntityIndex(name, namePrefix, index, entity, dest)
    dest.indexes.push(ix)
  }

  createEntityIndex(
    name: string,
    namePrefix: string,
    index: HM.Index,
    entity: HM.Entity,
    dest: TS.EntitySourceFile
  ): TS.EntityIndex {
    if (index instanceof HM.UniqueMappedIndex) {
      return this.createEntityUniqueMappedIndex(
        name,
        namePrefix,
        index,
        entity,
        dest
      )
    } else if (index instanceof HM.ManyMappedIndex) {
      return this.createEntityManyMappedIndex(
        name,
        namePrefix,
        index,
        entity,
        dest
      )
    } else if (index instanceof HM.SortedIndex) {
      return this.createEntitySortedIndex(name, namePrefix, index, entity, dest)
    } else {
      throw new Error(`Unexpected index type`)
    }
  }

  capitalize(val: string): string {
    return `${val.substring(0, 1).toUpperCase()}${val.substring(1)}`
  }

  createEntityUniqueMappedIndex(
    name: string,
    namePrefix: string,
    index: HM.UniqueMappedIndex,
    entity: HM.Entity,
    dest: TS.EntitySourceFile
  ) {
    const runtimeImport = dest.imports.importFromSource(
      "@immodel/runtime",
      "*",
      "IRT"
    )
    const baseName = `${namePrefix}${this.capitalize(name)}`
    const fullName = `${entity.fullName}.${name}`
    const propertyName = index.property.property.name
    const property = index.property.property.property
    const kType = property.type
    const kNullable = property.requirement === "nullable"
    const ikType = property.type
    const ikNullable = false
    const sortKeys = index.sortKeys
    const sortKeysCompareFnc =
      sortKeys === "SortKeysNone"
        ? null
        : this.computeCompareFnc(property.type, "IgnoreNull")
    if (sortKeys !== "SortKeysNone" && sortKeysCompareFnc == null) {
      throw new Error(
        `Index ${entity.fullName}.${index.name} cannot sort its keys because property ${propertyName} is not sortable`
      )
    }

    const ix: TS.EntityUniqueMappedIndex = {
      type: "EntityUniqueMappedIndex",
      name,
      propertyName,
      runtimeImport,
      baseName,
      fullName,
      kType,
      kNullable,
      ikType,
      ikNullable,
      sortKeysCompareFnc,
      sortKeys,
    }

    return ix
  }

  createEntityManyMappedIndex(
    name: string,
    namePrefix: string,
    index: HM.ManyMappedIndex,
    entity: HM.Entity,
    dest: TS.EntitySourceFile
  ) {
    const runtimeImport = dest.imports.importFromSource(
      "@immodel/runtime",
      "*",
      "IRT"
    )
    const baseName = `${namePrefix}${this.capitalize(name)}`
    const fullName = `${entity.fullName}.${name}`
    const propertyName = index.property.property.name
    const property = index.property.property.property
    const kType = property.type
    const kNullable = property.requirement === "nullable"
    const ikType = property.type
    const ikNullable = false
    const sortKeys = index.sortKeys
    const sortKeysCompareFnc =
      sortKeys === "SortKeysNone"
        ? null
        : this.computeCompareFnc(property.type, "IgnoreNull")
    if (sortKeys !== "SortKeysNone" && sortKeysCompareFnc == null) {
      throw new Error(
        `Index ${entity.fullName}.${index.name} cannot sort its keys because property ${propertyName} is not sortable`
      )
    }

    // Add the nested secondary indexes
    const secondaryIndexes: Array<TS.SecondaryIndex> = []
    const secondaryIndexNames = [
      ...index.secondaryIndexes.indexesByName.keys(),
    ].sort()
    for (const secondaryIndexName of secondaryIndexNames) {
      const secondaryIndex =
        index.secondaryIndexes.indexesByName.get(secondaryIndexName)
      if (secondaryIndex != null) {
        const tssecondaryIndex = this.createEntityIndex(
          secondaryIndexName,
          baseName,
          secondaryIndex,
          entity,
          dest
        )
        secondaryIndexes.push({
          name: secondaryIndexName,
          index: tssecondaryIndex,
        })
      }
    }

    const ix: TS.EntityManyMappedIndex = {
      type: "EntityManyMappedIndex",
      name,
      fullName,
      propertyName,
      runtimeImport,
      baseName,
      kType,
      kNullable,
      ikType,
      ikNullable,
      secondaryIndexes,
      sortKeysCompareFnc,
      sortKeys,
    }

    return ix
  }

  createEntitySortedIndex(
    name: string,
    namePrefix: string,
    index: HM.SortedIndex,
    entity: HM.Entity,
    dest: TS.EntitySourceFile
  ) {
    const runtimeImport = dest.imports.importFromSource(
      "@immodel/runtime",
      "*",
      "IRT"
    )
    const baseName = `${namePrefix}${this.capitalize(name)}`
    const fullName = `${entity.fullName}.${name}`
    const properties: Array<TS.EntitySortedIndexProperty> = []
    for (const sip of index.properties) {
      const propertyName = sip.property.property.name
      const property = sip.property.property.property
      const kType = property.type
      const kNullable = property.requirement === "nullable"
      const ikType = property.type
      const ikNullable = kNullable && sip.nullPolicy !== "IgnoreNull"
      const direction = sip.sortDirection
      const nullPolicy = ikNullable ? sip.nullPolicy : "IgnoreNull"
      const compareFnc = this.computeCompareFnc(property.type, nullPolicy)
      if (compareFnc == null) {
        throw new Error(
          `Index ${entity.fullName}.${index.name} cannot index property ${propertyName} because its type is not indexable`
        )
      }

      const p: TS.EntitySortedIndexProperty = {
        propertyName,
        compareFnc,
        kType,
        kNullable,
        ikType,
        ikNullable,
        direction,
        nullPolicy,
      }
      properties.push(p)
    }

    const ix: TS.EntitySortedIndex = {
      type: "EntitySortedIndex",
      runtimeImport,
      name,
      baseName,
      fullName,
      properties,
    }

    return ix
  }

  computeCompareFnc(type: HM.Type, nullPolicy: HM.NullPolicy): string | null {
    if (type instanceof HM.PrimitiveType) {
      switch (type.typeName) {
        case "boolean":
          switch (nullPolicy) {
            case "IgnoreNull":
              return "compareBooleans"
            case "NullFirst":
              return "compareBooleansNullFirst"
            case "NullLast":
              return "compareBooleansNullLast"
          }
        case "number":
          switch (nullPolicy) {
            case "IgnoreNull":
              return "compareNumbers"
            case "NullFirst":
              return "compareNumbersNullFirst"
            case "NullLast":
              return "compareNumbersNullLast"
          }
        case "string":
          switch (nullPolicy) {
            case "IgnoreNull":
              return "compareStrings"
            case "NullFirst":
              return "compareStringsNullFirst"
            case "NullLast":
              return "compareStringsNullLast"
          }
        default:
          return null
      }
    } else {
      return null
    }
  }

  buildDomainIndexSourceFiles() {
    this.buildDomainIndexSourceFile(this.src.topLevelDomain)
    for (const domain of this.src.allDomains) {
      this.buildDomainIndexSourceFile(domain)
    }
  }

  buildDomainIndexSourceFile(domain: HM.Domain) {
    if (!domain.empty) {
      const imports = new TS.SourceFileImports()
      const file = `entities/${[
        ...this.fullNameToParts(domain.fullName),
        `index.ts`,
      ].join("/")}`
      const f = new TS.DomainIndexSourceFile({imports, file})
      this.model.sourceFiles.push(f)

      const entityNames = domain.entities.map((e) => e.simpleName)
      const sortedEntityNames = [...entityNames]
      for (const entityName of sortedEntityNames) {
        const entity = domain.entitiesBySimpleName.get(entityName)
        if (entity != null) {
          const name = entity.simpleName
          const source = `./${name}`
          const e = new TS.DomainIndexEntityExport({source})
          f.entityExports.push(e)
        }
      }

      const domainNames = domain.domains.map((e) => e.simpleName)
      const sortedDomainNames = [...domainNames]
      for (const domainName of sortedDomainNames) {
        const childDomain = domain.domainsBySimpleName.get(domainName)
        if (childDomain != null && !childDomain.empty) {
          const name = childDomain.simpleName
          const source = `./${name}/index`
          const e = new TS.DomainIndexDomainExport({name, source})
          f.domainExports.push(e)
        }
      }
    }
  }

  buildDomainEntitiesSourceFiles() {
    this.buildDomainEntitiesSourceFile(this.src.topLevelDomain)
    for (const domain of this.src.allDomains) {
      this.buildDomainEntitiesSourceFile(domain)
    }
  }

  buildDomainEntitiesSourceFile(domain: HM.Domain) {
    const imports = new TS.SourceFileImports()
    const file = `entities/${[
      ...this.fullNameToParts(domain.fullName),
      `DomainEntities.ts`,
    ].join("/")}`
    const runtimeImport = imports.importFromSource(
      "@immodel/runtime",
      "*",
      "IRT"
    )
    const modelImportSource = this.entityImportSourceFromParts(["Model"], file)
    const modelImport = imports.importFromSource(modelImportSource, "Model")
    const f = new TS.DomainEntitiesSourceFile({
      modelImport,
      imports,
      file,
      runtimeImport,
    })
    this.model.sourceFiles.push(f)

    const entityNames = domain.entities.map((e) => e.simpleName)
    const sortedEntityNames = [...entityNames]
    for (const entityName of sortedEntityNames) {
      const entity = domain.entitiesBySimpleName.get(entityName)
      if (entity != null) {
        const name = entity.simpleName
        const importSource = this.entityImportSource(entity, file)
        const entitiesClassName = imports.importFromSource(
          importSource,
          `${name}Entities`
        )
        f.entitiesClasses.push(
          new TS.DomainEntitiesClass({name, entitiesClassName})
        )
      }
    }

    const domainNames = domain.domains.map((e) => e.simpleName)
    const sortedDomainNames = [...domainNames]
    for (const domainName of sortedDomainNames) {
      const childDomain = domain.domainsBySimpleName.get(domainName)
      if (childDomain != null && !childDomain.empty) {
        const name = childDomain.simpleName
        const importSource = `./${name}/DomainEntities`
        const domainEntitiesClassName = imports.importFromSource(
          importSource,
          `DomainEntities`,
          `${name}DomainEntities`
        )
        const e = new TS.DomainEntitiesDomain({name, domainEntitiesClassName})
        f.domains.push(e)
      }
    }
  }

  buildModelIndexFile() {
    const imports = new TS.SourceFileImports()
    const file = `index.ts`
    const sf = new TS.ModelIndexSourceFile({
      imports,
      file,
    })
    this.model.sourceFiles.push(sf)
  }

  buildModelSourceFile() {
    const imports = new TS.SourceFileImports()
    const file = `Model.ts`

    const runtimeImport = imports.importFromSource(
      "@immodel/runtime",
      "*",
      "IRT"
    )
    const importSource = `./entities/index`
    const domainEntitiesClassName = imports.importFromSource(
      importSource,
      `DomainEntities`
    )

    const sf = new TS.ModelSourceFile({
      imports,
      file,
      runtimeImport,
      domainEntitiesClassName,
    })
    this.model.sourceFiles.push(sf)
  }
}
