import * as IM from "../IModel.js"
import {SourceFile} from "./SourceFile.js"
import {Filenames} from "./Filenames.js"

export class ModelConfigSourceFile extends SourceFile {
  constructor(public model: IM.Model) {
    super("ModelConfigSourceFile.ts", Filenames.modelConfig, model)
  }

  doGenerate() {
    const irt = this.IRTImport
    this.b(
      `export interface ModelConfig extends ${irt}.ModelConfigBase {`,
      `}`,
      () => {
        if (this.model.topLevelDomain.requiresConfiguration) {
          this.b(`entities: {`, `}`, () => {
            for (const domain of this.model.topLevelDomain.domains) {
              if (domain.requiresConfiguration) {
                this.generateDomainConfiguration(domain)
              }
            }
            for (const entity of this.model.topLevelDomain.entities) {
              if (entity.requiresConfiguration) {
                this.generateEntityConfiguration(entity)
              }
            }
          })
        }
      }
    )
  }

  generateEntityConfiguration(entity: IM.Entity) {
    this.b(`${entity.name}: {`, `}`, () => {
      if (entity.hasComputedProperties) {
        this.b(`computed: {`, `}`, () => {
          for (const property of entity.declaredProperties) {
            if (property.computed) {
              this.generateComputedProperty(entity, property)
            }
          }
        })
      }
      if (entity.hasAutoProperties) {
        this.b(`auto: {`, `}`, () => {
          for (const property of entity.declaredProperties) {
            if (property.auto === "auto") {
              this.generateAutoProperty(entity, property)
            }
          }
        })
      }
    })
  }

  generateComputedProperty(entity: IM.Entity, property: IM.Property) {
    const entityName = this.importFrom(Filenames.entity(entity), entity.name)
    const typeStr = this.generateType(property.type)
    this.p(`${property.name}: (entity: ${entityName}) => ${typeStr}`)
  }

  generateAutoProperty(entity: IM.Entity, property: IM.Property) {
    const argType = `${entity.name}ConstructProps`
    const argTypeName = this.importFrom(Filenames.entity(entity), argType)
    const typeStr = this.generateType(property.type)
    this.p(`${property.name}: (entity: ${argTypeName}) => ${typeStr}`)
  }

  generateDomainConfiguration(src: IM.NamedDomain) {
    this.b(`${src.name}: {`, `}`, () => {
      for (const entity of src.entities) {
        if (entity.requiresConfiguration) {
          this.generateEntityConfiguration(entity)
        }
      }
      for (const domain of src.domains) {
        if (domain.requiresConfiguration) {
          this.generateDomainConfiguration(domain)
        }
      }
    })
  }
}
