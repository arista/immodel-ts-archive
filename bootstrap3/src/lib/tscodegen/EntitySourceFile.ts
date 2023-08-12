import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntitySourceFile extends SourceFile {
  constructor(public entity:IM.Entity) {
    super("EntitySourceFile.ts", Filenames.entity(entity))
  }

  doGenerate() {
    this.b(`export interface ${this.entity.name} {`, `}`, ()=>{
    })
  }
}
