import * as AST from "./AST"
import * as IM from "./IModel"

export class ASTToIModel {
  destModel = new IM.Model()

  constructor(public srcModel: AST.ModelFile) {}

  run() {
    this.createEntities()
  }

  createEntities() {
    for (const srcEntity of this.srcModel.entities) {
      this.createEntity(srcEntity)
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
    if (destEntity.propertiesByName.has(srcProperty.name)) {
      throw new Error(
        `Property "${destEntity.name}.${srcProperty.name}" defined multiple times`
      )
    }
    const destProperty = new IM.Property(
      srcProperty.name,
      srcProperty.propertyType.typeName,
      srcProperty.requirement
    )
    destEntity.properties.push(destProperty)
    destEntity.propertiesByName.set(destProperty.name, destProperty)
  }

  static run(src: AST.ModelFile): IM.Model {
    const instance = new ASTToIModel(src)
    instance.run()
    return instance.destModel
  }
}
