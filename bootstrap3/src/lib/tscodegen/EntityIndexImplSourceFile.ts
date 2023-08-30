import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntityIndexImplSourceFile extends SourceFile {
  constructor(public entity: IM.Entity, public index: IM.NamedIndex) {
    super(
      "EntityIndexImplSourceFile.ts",
      Filenames.entityIndexImpl(entity, index)
    )
  }

  doGenerate() {
    const irt = this.IRTImport
    this.b(`export class ${this.index.name}Impl {`, `}`, () => {})
  }
}
