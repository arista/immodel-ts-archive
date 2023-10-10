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
    this.p()
    this.generateTrait()
    this.p()
    this.generateTraitImpls()
  }

  generateEntity() {
    this.b(`pub struct Entity {`, `}`, () => {
      this.p(`#[allow(dead_code)]`)
      this.p(`props: EntityProps,`)
    })
  }

  generateEntityProps() {
    this.b(`pub struct EntityProps {`, `}`, () => {
      for (const property of this.entity.properties) {
        if (property.computed) {
          this.p(`// Computed property ${property.name}`)
          // FIXME - implement this
        } else if (property.mutable) {
          this.p(`// Property ${property.name}`)
          const type = this.generateFieldTypeWithRequirement(
            property.type,
            property.requirement
          )
          this.p(`pub ${property.name}: ${type},`)
        } else {
          this.p(`// Immutable property ${property.name}`)
          const type = this.generateFieldTypeWithRequirement(
            property.type,
            property.requirement
          )
          this.p(`pub ${property.name}: ${type},`)
        }
      }
    })
  }

  generateTrait() {
    this.b(`pub trait IEntity${this.traitExtends} {`, `}`, () => {
      for (const property of this.entity.declaredProperties) {
        this.p()
        if (property.computed) {
          this.p(`// Computed property ${property.name}`)
        } else if (property.mutable) {
          this.p(`// Property ${property.name}`)
          const type = this.generateAppTypeWithRequirement(
            property.type,
            property.requirement
          )
          this.p(`fn ${property.name}(&self) -> ${type};`)
          this.p(`fn set_${property.name}(&mut self, value: ${type}) -> ();`)
        } else {
          this.p(`// Immutable property ${property.name}`)
          const type = this.generateAppTypeWithRequirement(
            property.type,
            property.requirement
          )
          this.p(`fn ${property.name}(&self) -> ${type};`)
        }
      }
    })
  }

  importEntityImplTrait(entity: IM.Entity) {
    return this.useFrom(
      Modnames.entityImpl(entity),
      `IEntity`,
      `I${entity.name}`
    )
  }

  get traitExtends() {
    const e = this.entity.extendsEntity
    if (e == null) {
      return ""
    } else {
      const ename = this.importEntityImplTrait(e)
      return `: ${ename}`
    }
  }

  generateTraitImpls() {
    this.generateTraitImplFor(this.entity)
    for (const entity of this.entity.ancestors) {
      this.p()
      this.generateTraitImplFor(entity)
    }
  }

  generateTraitImplFor(entity: IM.Entity) {
    const traitName =
      entity === this.entity ? `IEntity` : this.importEntityImplTrait(entity)
    this.b(`impl ${traitName} for Entity {`, `}`, () => {
      for (const property of entity.declaredProperties) {
        this.p()
        if (property.computed) {
          this.p(`// Computed property ${property.name}`)
          // FIXME - implement this
        } else if (property.mutable) {
          this.p(`// Property ${property.name}`)
          this.generatePropertyGetter(property)
          this.p()
          this.generatePropertySetter(property)
        } else {
          this.p(`// Immutable property ${property.name}`)
          this.generatePropertyGetter(property)
        }
      }
    })
  }

  generatePropertyGetter(property: IM.Property) {
    const type = this.generateAppTypeWithRequirement(
      property.type,
      property.requirement
    )
    this.b(`fn ${property.name}(&self) -> ${type} {`, `}`, () => {
      if (property.requirement === "nonNullAssertion") {
        this.p(`self.props.${property.name}.unwrap().clone()`)
      } else {
        this.p(`self.props.${property.name}.clone()`)
      }
    })
  }

  generatePropertySetter(property: IM.Property) {
    const type = this.generateAppTypeWithRequirement(
      property.type,
      property.requirement
    )
    this.b(
      `fn set_${property.name}(&mut self, value: ${type}) -> () {`,
      `}`,
      () => {
        if (property.requirement === "nonNullAssertion") {
          this.p(`self.props.${property.name} = Some(value.clone())`)
        } else {
          this.p(`self.props.${property.name} = value.clone()`)
        }
      }
    )
  }
}
