import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntitiesImplSourceFile extends SourceFile {
  constructor(
    public entity: IM.Entity,
    model: IM.Model
  ) {
    super("EntitiesImplSourceFile.ts", Filenames.entitiesImpl(entity), model)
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
        const createIndexName = this.importFrom(
          Filenames.entityIndexImpl(this.entity, index),
          `create${index.name}Impl`
        )
        this.p(
          `this.${index.name} = ${createIndexName}(this.__model, this.__model.indexImplContext)`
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
      this.b(`this.__model.withTransaction(t => {`, `})`, () => {
        this.p(`entity.__initialAddToIndexes()`)
      })
      this.p(`return entity`)
    })
  }
}
