import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntitiesSourceFile extends SourceFile {
  constructor(public entity: IM.Entity) {
    super("EntitiesSourceFile.ts", Filenames.entities(entity))
  }

  doGenerate() {
    this.b(`export interface ${this.entity.name}Entities {`, `}`, () => {
      this.generateAdd()
    })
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
    this.p(`add(props: ${constructPropsName}): ${entityName}`)
  }
}
