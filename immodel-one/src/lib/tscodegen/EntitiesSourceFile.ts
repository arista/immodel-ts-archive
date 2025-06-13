import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntitiesSourceFile extends SourceFile {
  constructor(
    public entity: IM.Entity,
    model: IM.Model
  ) {
    super("EntitiesSourceFile.ts", Filenames.entities(entity), model)
  }

  doGenerate() {
    this.b(`export interface ${this.entity.name}Entities {`, `}`, () => {
      this.generateIndexFields()
      this.p()
      this.generateAdd()
    })
  }

  generateIndexFields() {
    for (const index of this.entity.declaredIndexes) {
      const indexClassName = this.importFrom(
        Filenames.entityIndex(this.entity, index),
        `${index.name}Index`
      )
      this.p(`${index.name}: ${indexClassName}`)
    }
  }

  generateAdd() {
    const entityName = this.importFrom(
      Filenames.entity(this.entity),
      this.entity.name
    )
    const constructPropsName = this.importFrom(
      Filenames.entity(this.entity),
      `${this.entity.name}ConstructProps`
    )
    const jsonName = this.importFrom(
      Filenames.entity(this.entity),
      `${this.entity.name}Json`
    )
    this.p(`add(props: ${constructPropsName} | ${jsonName}): ${entityName}`)
  }
}
