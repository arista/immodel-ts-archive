import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"

export class EntitiesSourceFile extends SourceFile {
  constructor() {
    super("EntitiesSourceFile.ts", Filenames.entities)
  }

  doGenerate() {
    this.b(`export interface Entities {`, `}`, ()=>{
    })
  }
}
