import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class ModelEntitiesSourceFile extends SourceFile {
  constructor(public model:IM.Model) {
    super("ModelEntitiesSourceFile.ts", Filenames.modelEntities)
  }

  doGenerate() {
    this.b(`export interface ModelEntities {`, `}`, ()=>{
      for(const entity of this.model.topLevelEntities) {
        const entitiesName = this.importFrom(Filenames.entities(entity), `${entity.name}Entities`)
        this.p(`${entity.name}: ${entitiesName}`)
      }
      for(const domain of this.model.topLevelDomains) {
        const domainName = this.importFrom(Filenames.domain(domain), `${domain.name}`)
        this.p(`${domain.name}: ${domainName}`)
      }
    })
  }
}
