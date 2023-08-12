import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"

export class EntitiesImplSourceFile extends SourceFile {
  constructor() {
    super("EntitiesImplSourceFile.ts", Filenames.entitiesImpl)
  }

  doGenerate() {
    const entitiesName = this.importFrom(Filenames.entities, "Entities")

    this.b(`export class EntitiesImpl implements ${entitiesName} {`, `}`, ()=>{
    })
  }
}
