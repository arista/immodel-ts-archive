import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntitySourceFile extends SourceFile {
  constructor(public entity: IM.Entity) {
    super("EntitySourceFile.ts", Filenames.entity(entity))
  }

  doGenerate() {
    this.b(
      `export interface ${this.entity.name}${this.extendsDecl} {`,
      `}`,
      () => {}
    )
  }

  get extendsDecl() {
    const e = this.entity.extendsEntity
    if (e != null) {
      const name = this.importFrom(Filenames.entity(e), e.name)
      return ` extends ${name}`
    } else {
      return ``
    }
  }
}
