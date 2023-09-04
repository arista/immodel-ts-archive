import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntitiesImplSourceFile extends SourceFile {
  constructor(public entity: IM.Entity) {
    super("EntitiesImplSourceFile.ts", Filenames.entitiesImpl(entity))
  }

  doGenerate() {
    const iname = this.importFrom(
      Filenames.entities(this.entity),
      `${this.entity.name}Entities`
    )
    this.b(
      `export class ${this.entity.name}EntitiesImpl implements ${iname} {`,
      `}`,
      () => {
        this.generateIndexFields()
        this.p()
        this.generateConstructor()
        this.p()
        this.generateAdd()
      }
    )
  }

  generateIndexFields() {
    for (const index of this.entity.declaredIndexes) {
      const indexClassName = this.importFrom(
        Filenames.entityIndexImpl(this.entity, index),
        `${index.name}Impl`
      )
      this.p(`${index.name}: ${indexClassName}`)
    }
  }

  generateConstructor() {
    const modelName = this.importFrom(Filenames.modelImpl, "ModelImpl")
    this.b(`constructor(public __model: ${modelName}) {`, `}`, () => {
      for (const index of this.entity.declaredIndexes) {
        const indexClassName = this.importFrom(
          Filenames.entityIndexImpl(this.entity, index),
          `${index.name}Impl`
        )
        this.p(
          `this.${index.name} = new ${indexClassName}(this.__model.dependencyTracker)`
        )
      }
    })
  }

  generateAdd() {
    const entityName = this.importFrom(
      Filenames.entity(this.entity),
      this.entity.name
    )
    const entityImplName = this.importFrom(
      Filenames.entityImpl(this.entity),
      `${this.entity.name}Impl`
    )
    const constructPropsName = this.importFrom(
      Filenames.entity(this.entity),
      `${this.entity.name}ConstructProps`
    )
    this.b(`add(props: ${constructPropsName}): ${entityName} {`, `}`, () => {
      this.p(`const entity = new ${entityImplName}(this.__model, props)`)
      for (const index of this.entity.indexes) {
        this.p(`// Add to index ${index.fullName}`)
        const shouldIncludeName = this.importFrom(
          Filenames.entityIndexImpl(index.declaringEntity, index),
          `shouldInclude`,
          `${index.name}shouldInclude`
        )
        this.b(`if (${shouldIncludeName}(entity)) {`, `}`, () => {
          const indexPath =
            this.entity === index.declaringEntity
              ? `this.${index.name}`
              : `this.__model.entities.${index.declaringEntity.fullName}.${index.name}`
          if (index.index instanceof IM.KeyedIndex) {
            const toKeyName = this.importFrom(
              Filenames.entityIndexImpl(index.declaringEntity, index),
              `toKey`,
              `${index.name}toKey`
            )
            this.p(`const key = ${toKeyName}(entity)`)
            this.p(`${indexPath}.addEntity(entity, key)`)
          } else {
            this.p(`${indexPath}.addEntity(entity)`)
          }
        })
      }
      this.p(`return entity`)
    })
  }
}
