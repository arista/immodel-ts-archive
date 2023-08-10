import * as AST from "./AST"
import * as IM from "./IModel"

export class ASTToIModel {
  destModel = new IM.Model()

  constructor(public srcModel: AST.ModelFile) {}

  run() {
    this.createEntities()
  }

  createEntities() {
    for (const srcItem of this.srcModel.items) {
      switch (srcItem.type) {
      case "Entity": {
        this.createEntity(srcItem)
        break
      }
      }
    }
  }

  createEntity(srcEntity: AST.Entity) {
    if (this.destModel.entitiesByName.has(srcEntity.name)) {
      throw new Error(`Entity "${srcEntity.name}" defined multiple times`)
    }
    const destEntity = new IM.Entity(srcEntity.name)
    this.destModel.entities.push(destEntity)
    this.destModel.entitiesByName.set(destEntity.name, destEntity)

    this.createProperties(srcEntity, destEntity)
    this.createEntityIndexes(srcEntity, destEntity)
    this.assignIndexesToProperties(destEntity)
  }

  createProperties(srcEntity: AST.Entity, destEntity: IM.Entity) {
    for (const item of srcEntity.items) {
      switch (item.type) {
        case "EntityProperty":
          this.createProperty(item, destEntity)
          break
      }
    }
  }

  createProperty(srcProperty: AST.EntityProperty, destEntity: IM.Entity) {
    if (destEntity.properties.byName.has(srcProperty.name)) {
      throw new Error(
        `Property "${destEntity.name}.${srcProperty.name}" defined multiple times`
      )
    }
    const requirement = this.readPropertyRequirement(srcProperty.requirement)
    const options = this.readPropertyOptions(srcProperty)
    const destProperty = new IM.Property(
      srcProperty.name,
      srcProperty.propertyType.typeName,
      requirement,
      options
    )
    destEntity.properties.list.push(destProperty)
    destEntity.properties.byName.set(destProperty.name, destProperty)
  }

  readPropertyRequirement(
    srcRequirement: AST.PropertyRequirement | null
  ): IM.PropertyRequirement {
    if (srcRequirement == null) {
      return "nonNull"
    } else {
      switch (srcRequirement) {
        case "nullable":
          return "nullable"
        case "nonNullAssertion":
          return "nonNullAssertion"
      }
    }
  }

  readPropertyOptions(srcProperty: AST.EntityProperty): IM.PropertyOptions {
    let computed = false
    if (srcProperty.options != null) {
      for (const option of srcProperty.options) {
        switch (option) {
          case "computed":
            computed = true
            break
        }
      }
    }

    return {computed}
  }

  createEntityIndexes(srcEntity: AST.Entity, destEntity: IM.Entity) {
    this.createIndexes(
      srcEntity,
      destEntity,
      destEntity.indexes,
      destEntity.name
    )
  }

  createIndexes(
    srcEntity: AST.Entity,
    destEntity: IM.Entity,
    destIndexes: IM.Indexes,
    destIndexesName: string
  ) {
    for (const item of srcEntity.items) {
      switch (item.type) {
        case "EntityIndex":
          this.createIndex(item, destEntity, destIndexes, destIndexesName)
          break
      }
    }
  }

  createIndex(
    srcIndex: AST.EntityIndex,
    destEntity: IM.Entity,
    destIndexes: IM.Indexes,
    destIndexesName: string
  ) {
    if (destIndexes.byName.has(srcIndex.name)) {
      throw new Error(
        `Index "${destIndexesName}.${srcIndex.name}" defined multiple times`
      )
    }
    const property = destEntity.properties.byName.get(srcIndex.propertyName)
    if (property == null) {
      throw new Error(
        `Index "${destEntity.name}.${srcIndex.name}" specifies non-existent property ${srcIndex.propertyName}`
      )
    }
    const options = this.readIndexOptions(srcIndex)

    if (
      options.unique &&
      srcIndex.secondaryIndexes != null &&
      srcIndex.secondaryIndexes.length > 0
    ) {
      throw new Error(
        `Index "${destEntity.name}.${srcIndex.name}" may not be declared unique and also declare secondary indexes`
      )
    }

    const secondaryIndexes = new IM.Indexes()
    this.createSecondaryIndexes(
      srcIndex.secondaryIndexes,
      destEntity,
      secondaryIndexes,
      `${destIndexesName}.${srcIndex.name}`
    )

    const index = new IM.Index(
      srcIndex.name,
      property,
      options,
      secondaryIndexes
    )
    destIndexes.list.push(index)
    destIndexes.byName.set(index.name, index)
  }

  readIndexOptions(srcIndex: AST.EntityIndex): IM.IndexOptions {
    let unique = false
    let sorted = false
    if (srcIndex.options != null) {
      for (const option of srcIndex.options) {
        switch (option) {
          case "unique":
            unique = true
            break
          case "sorted":
            sorted = true
            break
        }
      }
    }

    return {unique, sorted}
  }

  createSecondaryIndexes(
    secondaryIndexes: Array<AST.EntityIndex> | null,
    destEntity: IM.Entity,
    destIndexes: IM.Indexes,
    destIndexesName: string
  ) {
    if (secondaryIndexes != null) {
      for (const index of secondaryIndexes) {
        this.createIndex(index, destEntity, destIndexes, destIndexesName)
      }
    }
  }

  assignIndexesToProperties(entity: IM.Entity) {
    for (const index of entity.indexes.list) {
      this.assignIndexToProperties(index, index)
    }
  }

  assignIndexToProperties(index: IM.Index, topLevelIndex: IM.Index) {
    const property = index.property
    if (property.dependentIndexes.indexOf(topLevelIndex) < 0) {
      property.dependentIndexes.push(topLevelIndex)
    }
    for (const secondaryIndex of index.secondaryIndexes.list) {
      this.assignIndexToProperties(secondaryIndex, topLevelIndex)
    }
  }

  static run(src: AST.ModelFile): IM.Model {
    const instance = new ASTToIModel(src)
    instance.run()
    return instance.destModel
  }
}
