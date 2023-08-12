import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntityImplSourceFile extends SourceFile {
  constructor(public entity:IM.Entity) {
    super("EntityImplSourceFile.ts", Filenames.entityImpl(entity))
  }

  doGenerate() {
    const iname = this.importFrom(Filenames.entity(this.entity), `${this.entity.name}`)
    this.b(`export class ${this.entity.name}Impl implements ${iname} {`, `}`, ()=>{
    })
  }
}
