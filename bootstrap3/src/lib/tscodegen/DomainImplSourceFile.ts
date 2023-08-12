import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class DomainImplSourceFile extends SourceFile {
  constructor(public domain:IM.Domain) {
    super("DomainImplSourceFile.ts", Filenames.domainImpl(domain))
  }

  doGenerate() {
    const iname = this.importFrom(Filenames.domain(this.domain), `${this.domain.name}`)
    this.b(`export class ${this.domain.name}Impl implements ${iname} {`, `}`, ()=>{
      for(const entity of this.domain.entities) {
        const entitiesName = this.importFrom(Filenames.entitiesImpl(entity), `${entity.name}EntitiesImpl`)
        this.p(`${entity.name}: ${entitiesName}`)
      }
      for(const domain of this.domain.domains) {
        const domainName = this.importFrom(Filenames.domainImpl(domain), `${domain.name}Impl`)
        this.p(`${domain.name}: ${domainName}`)
      }
      this.p()
      this.b(`constructor() {`, `}`, ()=>{
        for(const entity of this.domain.entities) {
          const entitiesName = this.importFrom(Filenames.entitiesImpl(entity), `${entity.name}EntitiesImpl`)
          this.p(`this.${entity.name} = new ${entitiesName}()`)
        }
        for(const domain of this.domain.domains) {
          const domainName = this.importFrom(Filenames.domainImpl(domain), `${domain.name}Impl`)
          this.p(`this.${domain.name} = new ${domainName}()`)
        }
      })
    })
  }
}
