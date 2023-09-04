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
        this.p(`__removed = false`)
        this.p()
        this.generateConstructor()
        this.generateCheckRemoved()
        this.generateRemove()
        this.generateProperties()
      }
    )
    this.generatePropertiesIndexKeys()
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
    const modelName = this.importFrom(Filenames.modelImpl, "ModelImpl")
    const publicStr = this.entity.extendsEntity ? "" : "public "
    this.b(
      `constructor(${publicStr} __model: ${modelName}, props: ${constructPropsName}) {`,
      `}`,
      () => {
        if (this.entity.extendsEntity) {
          this.p(`super(__model, props)`)
        }
        for (const property of this.entity.declaredProperties) {
          this.generateConstructorProperty(property)
        }
      }
    )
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

  generateCheckRemoved() {
    this.b(`__checkRemoved() {`, `}`, () => {
      this.b(`if (this.__removed) {`, `}`, () => {
        this.p(`throw new Error("Entity has been removed")`)
      })
    })
  }

  generateRemove() {
    this.b(`remove() {`, `}`, () => {
      this.p(`this.__checkRemoved()`)
      this.p(`this.__removed = true`)
      for (const index of this.entity.indexes) {
        this.p(`// Remove from index ${index.fullName}`)
        const shouldIncludeName = this.importFrom(
          Filenames.entityIndexImpl(index.declaringEntity, index),
          `shouldInclude`,
          `${index.name}shouldInclude`
        )
        this.b(`if (${shouldIncludeName}(this)) {`, `}`, () => {
          const indexPath = `this.__model.entities.${index.declaringEntity.fullName}.${index.name}`
          if (index.index instanceof IM.KeyedIndex) {
            const toKeyName = this.importFrom(
              Filenames.entityIndexImpl(index.declaringEntity, index),
              `toKey`,
              `${index.name}toKey`
            )
            this.p(`const key = ${toKeyName}(this)`)
            this.p(`${indexPath}.removeEntity(this, key)`)
          } else {
            this.p(`${indexPath}.removeEntity(this)`)
          }
        })
      }
    })
  }

  generateProperties() {
    for (const property of this.entity.declaredProperties) {
      this.generatePropertyField(property)
    }
    for (const property of this.entity.properties) {
      this.p()
      this.generatePropertyGetter(property)
      if (property.mutable) {
        this.generatePropertySetter(property)
      }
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
      this.p(`this.__checkRemoved()`)
      if (property.requirement == "nonNullAssertion") {
        this.b(`if (this._${property.name} == null) {`, `}`, () => {
          this.p(
            `throw new Error("${property.fullName} must be set to a non-null value before calling its getter")`
          )
        })
      }
      // FIXME - handle dependency tracker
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
        this.p(`this.__checkRemoved()`)
        this.b(`if (value !== this._${property.name}) {`, `}`, () => {
          if (property.indexesAccessibleBy(this.entity).length > 0) {
            this.p(`const oldKeys = to${property.name}IndexKeys(this)`)
            this.p(`this._${property.name} = value`)
            this.p(`const newKeys = to${property.name}IndexKeys(this)`)
            this.p(`update${property.name}Indexes(this, oldKeys, newKeys)`)
          } else {
            this.p(`this._${property.name} = value`)
          }
          // FIXME - handle dependency tracker
        })
      }
    )
  }

  generatePropertiesIndexKeys() {
    for (const property of this.entity.properties) {
      if (
        property.mutable &&
        property.indexesAccessibleBy(this.entity).length > 0
      ) {
        this.p()
        this.generatePropertyIndexKeys(property)
        this.p()
        this.generatePropertyUpdateIndexes(property)
      }
    }
  }

  generatePropertyIndexKeys(property: IM.Property) {
    this.b(`interface ${property.name}IndexKeys {`, `}`, () => {
      for (const index of property.indexesAccessibleBy(this.entity)) {
        const indexFilename = Filenames.entityIndexImpl(this.entity, index)
        const keyName = this.importFrom(
          indexFilename,
          `Key`,
          `${index.name}Key`
        )
        this.p(`${index.name}Key: ${keyName}`)
        this.p(`${index.name}ShouldInclude: boolean`)
      }
    })
    this.p()
    this.b(
      `function to${property.name}IndexKeys(entity: ${this.entity.name}Impl): ${property.name}IndexKeys {`,
      `}`,
      () => {
        this.b(`return {`, `}`, () => {
          for (const index of property.indexesAccessibleBy(this.entity)) {
            const indexFilename = Filenames.entityIndexImpl(this.entity, index)
            const toKeyName = this.importFrom(
              indexFilename,
              `toKey`,
              `${index.name}ToKey`
            )
            const shouldIncludeName = this.importFrom(
              indexFilename,
              `shouldInclude`,
              `${index.name}ShouldInclude`
            )
            this.p(`${index.name}Key: ${toKeyName}(entity),`)
            this.p(`${index.name}ShouldInclude: ${shouldIncludeName}(entity),`)
          }
        })
      }
    )
  }

  generatePropertyUpdateIndexes(property: IM.Property) {
    this.b(
      `function update${property.name}Indexes(entity: ${this.entity.name}Impl, oldKeys: ${property.name}IndexKeys, newKeys: ${property.name}IndexKeys) {`,
      `}`,
      () => {
        for (const index of property.indexesAccessibleBy(this.entity)) {
          this.p(`// Update index ${index.fullName}`)
          const indexPath = `entity.__model.entities.${index.declaringEntity.fullName}.${index.name}`
          this.p(
            `${indexPath}.updateEntityKey(entity, oldKeys.${index.name}ShouldInclude, oldKeys.${index.name}Key, newKeys.${index.name}ShouldInclude, newKeys.${index.name}Key)`
          )
        }
      }
    )
  }
}
