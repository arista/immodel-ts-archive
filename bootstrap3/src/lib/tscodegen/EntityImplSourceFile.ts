import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntityImplSourceFile extends SourceFile {
  constructor(public entity: IM.Entity) {
    super("EntityImplSourceFile.ts", Filenames.entityImpl(entity))
  }

  doGenerate() {
    const iname = this.importFrom(
      Filenames.entity(this.entity),
      `${this.entity.name}`
    )
    this.b(
      `export class ${this.entity.name}Impl${this.extendsDecl} implements ${iname} {`,
      `}`,
      () => {}
    )
  }

  get extendsDecl() {
    const e = this.entity.extendsEntity
    if (e != null) {
      const name = this.importFrom(Filenames.entityImpl(e), `${e.name}Impl`)
      return ` extends ${name}`
    } else {
      return ``
    }
  }
}
