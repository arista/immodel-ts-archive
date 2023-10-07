import * as IM from "../IModel"
import {CodeFiles, Codegen} from "minicodegen"
import {Mod} from "./Mod"
import {Modnames} from "./Modnames"

export class EntityMod extends Mod {
  constructor(public model: IM.Model, public entity: IM.Entity) {
    super(`EntityMod.ts`, Modnames.entity(entity))
  }

  doGenerate() {
    this.reserveName(this.entity.name)
    this.reserveName(`I${this.entity.name}`)

    this.generateEntityHandle()
    this.p()
    this.generateTraits()
    this.p()
    this.generateTraitImpls()
  }

  get implName() {
    return this.use(Modnames.entityImpl(this.entity), `${this.entity.name}Impl`)
  }

  generateEntityHandle() {
    this.b(`pub struct ${this.entity.name} {`, `}`, () => {
      this.p(
        `entity: ${this.useRc()}<${this.useRefCell()}<${
          this.implName
        }::Entity>>,`
      )
    })
  }

  generateTraits() {
    this.b(`pub trait I${this.entity.name}${this.traitExtends} {`, `}`, () => {
      for (const property of this.entity.declaredProperties) {
        this.p()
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
          const type = this.generateAppTypeWithRequirement(
            property.type,
            property.requirement
          )
          this.p(`fn ${property.name}(&self) -> ${type};`)
          this.p(`fn set_${property.name}(&self, new_value: ${type}) -> ();`)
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
          const type = this.generateAppTypeWithRequirement(
            property.type,
            property.requirement
          )
          this.p(`fn ${property.name}(&self) -> ${type};`)
          /*
          this.p()
          this.generatePropertyGetter(property)
          */
        }
      }
    })
  }

  get traitExtends() {
    const e = this.entity.extendsEntity
    if (e == null) {
      return ""
    } else {
      const ename = this.useFrom(Modnames.entity(e), `I${e.name}`)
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
      entity === this.entity
        ? `I${entity.name}`
        : this.useFrom(Modnames.entity(entity), `I${entity.name}`)
    this.b(`impl ${traitName} for ${this.entity.name} {`, `}`, () => {
      for (const property of entity.declaredProperties) {
        this.p()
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
          const type = this.generateAppTypeWithRequirement(
            property.type,
            property.requirement
          )
          this.generatePropertyGetter(property)
          this.p()
          this.generatePropertySetter(property)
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
          const type = this.generateAppTypeWithRequirement(
            property.type,
            property.requirement
          )
          this.generatePropertyGetter(property)
          /*
          this.p()
          this.generatePropertyGetter(property)
          */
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
      this.p(
        `let entityImpl: &${this.implName}::Entity = &self.entity.as_ref().borrow();`
      )
      if (property.requirement === "nonNullAssertion") {
        this.p(`entityImpl.props.${property.name}.unwrap().clone()`)
      } else {
        this.p(`entityImpl.props.${property.name}.clone()`)
      }
    })
  }

  generatePropertySetter(property: IM.Property) {
    const type = this.generateAppTypeWithRequirement(
      property.type,
      property.requirement
    )
    this.b(
      `fn set_${property.name}(&self, new_value: ${type}) -> () {`,
      `}`,
      () => {
        this.p(
          `let entityImpl: &mut ${this.implName}::Entity = &mut self.entity.as_ref().borrow_mut();`
        )
        if (property.requirement === "nonNullAssertion") {
          this.p(`entityImpl.props.${property.name} = Some(new_value.clone())`)
        } else {
          this.p(`entityImpl.props.${property.name} = new_value.clone()`)
        }
      }
    )
  }
}
