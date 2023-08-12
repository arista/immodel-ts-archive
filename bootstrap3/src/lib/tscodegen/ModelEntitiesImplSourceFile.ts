import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class ModelEntitiesImplSourceFile extends SourceFile {
  constructor(public model:IM.Model) {
    super("ModelEntitiesImplSourceFile.ts", Filenames.modelEntitiesImpl)
  }

  doGenerate() {
    const iname = this.importFrom(Filenames.modelEntities, "ModelEntities")

    this.b(`export class ModelEntitiesImpl implements ${iname} {`, `}`, ()=>{
      for(const entity of this.model.topLevelEntities) {
        const entitiesName = this.importFrom(Filenames.entitiesImpl(entity), `${entity.name}EntitiesImpl`)
        this.p(`${entity.name}: ${entitiesName}`)
      }
      for(const domain of this.model.topLevelDomains) {
        const domainName = this.importFrom(Filenames.domainImpl(domain), `${domain.name}Impl`)
        this.p(`${domain.name}: ${domainName}`)
      }
      this.p()
      this.b(`constructor() {`, `}`, ()=>{
        for(const entity of this.model.topLevelEntities) {
          const entitiesName = this.importFrom(Filenames.entitiesImpl(entity), `${entity.name}EntitiesImpl`)
          this.p(`this.${entity.name} = new ${entitiesName}()`)
        }
        for(const domain of this.model.topLevelDomains) {
          const domainName = this.importFrom(Filenames.domainImpl(domain), `${domain.name}Impl`)
          this.p(`this.${domain.name} = new ${domainName}()`)
        }
      })
    })
  }
}
