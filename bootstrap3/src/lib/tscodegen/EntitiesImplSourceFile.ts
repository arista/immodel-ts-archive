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
        this.generateAdd()
      }
    )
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
      this.p(`const entity = new ${entityImplName}(props)`)
      this.p(`return entity`)
    })
  }
}
