import * as IM from "../IModel"
import {CodeFiles, Codegen} from "minicodegen"
import {Mod} from "./Mod"
import {Modnames} from "./Modnames"

export class EntityImplMod extends Mod {
  constructor(public model: IM.Model, public entity: IM.Entity) {
    super(`EntityImplMod.ts`, Modnames.entityImpl(entity))
  }

  doGenerate() {
    this.generateEntity()
    this.p()
    this.generateEntityProps()
  }

  generateEntity() {
    this.b(`pub struct Entity {`, `}`, () => {
      this.p(`pub props: EntityProps,`)
    })
  }

  generateEntityProps() {
    this.b(`pub struct EntityProps {`, `}`, () => {
      for (const property of this.entity.properties) {
        if (property.computed) {
          this.p(`// Computed property ${property.name}`)
          /*
          this.p()
          this.generateComputedPropertyFields(property)
          this.p()
          this.generateComputedPropertyGetter(property)
          this.p()
          this.generateComputedPropertySetter(property)
          this.p()
          this.generatePropertyValueSupplier(property)
          */
        } else if (property.mutable) {
          this.p(`// Property ${property.name}`)
          const type = this.generateFieldTypeWithRequirement(
            property.type,
            property.requirement
          )
          this.p(`pub ${property.name}: ${type},`)
          /*
          this.p()
          this.generatePropertyGetter(property)
          this.p()
          this.generatePropertySetter(property)
          this.p()
          this.generatePropertyValueSupplier(property)
          */
        } else {
          this.p(`// Immutable property ${property.name}`)
          const type = this.generateFieldTypeWithRequirement(
            property.type,
            property.requirement
          )
          this.p(`pub ${property.name}: ${type},`)
          /*
          this.p()
          this.generatePropertyGetter(property)
          */
        }
      }
    })
  }
}
