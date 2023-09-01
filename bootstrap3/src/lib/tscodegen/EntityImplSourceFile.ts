import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntityImplSourceFile extends SourceFile {
  constructor(public entity: IM.Entity) {
    super("EntityImplSourceFile.ts", Filenames.entityImpl(entity))
  }

  doGenerate() {
    const iname = this.importFrom(
      Filenames.entity(this.entity),
      `${this.entity.name}`
    )
    this.b(
      `export class ${this.entity.name}Impl${this.extendsDecl} implements ${iname} {`,
      `}`,
      () => {
        this.generateConstructor()
        this.generateProperties()
      }
    )
  }

  get extendsDecl() {
    const e = this.entity.extendsEntity
    if (e != null) {
      const name = this.importFrom(Filenames.entityImpl(e), `${e.name}Impl`)
      return ` extends ${name}`
    } else {
      return ``
    }
  }

  generateConstructor() {
    const constructPropsName = this.importFrom(
      Filenames.entity(this.entity),
      `${this.entity.name}ConstructProps`
    )
    this.b(`constructor(props: ${constructPropsName}) {`, `}`, () => {
      if (this.entity.extendsEntity) {
        this.p(`super(props)`)
      }
      for (const property of this.entity.declaredProperties) {
        this.generateConstructorProperty(property)
      }
    })
  }

  generateConstructorProperty(property: IM.Property) {
    switch (property.requirement) {
      case "nonNull":
        this.p(`this._${property.name} = props.${property.name}`)
        break
      case "nullable":
      case "nonNullAssertion":
        this.p(
          `this._${property.name} = (props.${property.name} != null) ? props.${property.name} : null`
        )
        break
      default:
        const unexpected: never = property.requirement
        throw new Error(`Unexpected property.requirement`)
    }
  }

  generateProperties() {
    for (const property of this.entity.declaredProperties) {
      this.p()
      this.generateProperty(property)
    }
  }

  generateProperty(property: IM.Property) {
    this.generatePropertyField(property)
    this.generatePropertyGetter(property)
    if (property.mutable) {
      this.generatePropertySetter(property)
    }
  }

  generatePropertyField(property: IM.Property) {
    const nullableClause =
      property.requirement == "nullable" ||
      property.requirement == "nonNullAssertion"
        ? " | null"
        : ""
    const typeStr = this.generateType(property.type)
    this.p(`_${property.name}: ${typeStr}${nullableClause}`)
  }

  generatePropertyGetter(property: IM.Property) {
    const nullableClause = property.requirement == "nullable" ? " | null" : ""
    const typeStr = this.generateType(property.type)
    this.b(`get ${property.name}(): ${typeStr}${nullableClause} {`, `}`, () => {
      if (property.requirement == "nonNullAssertion") {
        this.b(`if (this._${property.name} == null) {`, `}`, () => {
          this.p(
            `throw new Error("${property.fullName} must be set to a non-null value before calling its getter")`
          )
        })
      }
      // FIXME - immplement this for real
      this.p(`return this._${property.name}`)
    })
  }

  generatePropertySetter(property: IM.Property) {
    const nullableClause = property.requirement == "nullable" ? " | null" : ""
    const typeStr = this.generateType(property.type)
    this.b(
      `set ${property.name}(value: ${typeStr}${nullableClause}) {`,
      `}`,
      () => {
        // FIXME - implement indexes
        for (const index of property.indexes) {
          this.p(`// index ${index.fullName}`)
        }
        // FIXME - immplement this for real
        this.p(`this._${property.name} = value`)
      }
    )
  }
}
