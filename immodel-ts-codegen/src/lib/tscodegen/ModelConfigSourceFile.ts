import * as IM from "../IModel.js"
import {SourceFile} from "./SourceFile.js"
import {Filenames} from "./Filenames.js"

export class ModelConfigSourceFile extends SourceFile {
  constructor(public model: IM.Model) {
    super("ModelConfigSourceFile.ts", Filenames.modelConfig)
  }

  doGenerate() {
    this.b(`export interface ModelConfig {`, `}`, () => {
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
    })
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
    })
  }

  generateComputedProperty(entity: IM.Entity, property: IM.Property) {
    const entityName = this.importFrom(Filenames.entity(entity), entity.name)
    const typeStr = this.generateType(property.type)
    this.p(`${property.name}: (entity: ${entityName}) => ${typeStr}`)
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
