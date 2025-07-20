import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntityImplSourceFile extends SourceFile {
  constructor(
    public entity: IM.Entity,
    model: IM.Model
  ) {
    super("EntityImplSourceFile.ts", Filenames.entityImpl(entity), model)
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
        this.p()
        this.generateRemoveFromIndexes()
        this.p()
        this.generateAddToIndexes()
        this.p()
        this.generateProperties()
        this.generatePropertyIndexUpdaters()
        this.generateRelationships()
        this.p()
        this.generateRemoveCascades()
        this.p()
        this.generateToJson()
      }
    )
  }

  get extendsDecl() {
    const irt = this.IRTImport
    const e = this.entity.extendsEntity
    if (e != null) {
      const name = this.importFrom(Filenames.entityImpl(e), `${e.name}Impl`)
      return ` extends ${name}`
    } else {
      return ` extends ${irt}.EntityBase`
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
        } else {
          this.p(`super(__model)`)
        }
        for (const property of this.entity.declaredProperties) {
          if (!property.computed) {
            this.generateConstructorProperty(property)
          }
        }
      }
    )
  }

  generateConstructorProperty(property: IM.Property) {
    this.b(`{`, `}`, () => {
      this.p(`const val = ${this.generateConstructorValueSource(property)}`)
      switch (property.requirement) {
        case "nonNull":
          this.b(`if (val == null) {`, `}`, () => {
            this.p(
              `throw new Error("Constructor property \\"${property.fullName}\\" is expected to be non-null")`
            )
          })
          break
        case "nullable":
        case "nonNullAssertion":
          this.b(`if (val == null) {`, `}`, () => {
            this.p(`this._${property.name} = null`)
          })
          break
        default:
          const unexpected: never = property.requirement
          throw new Error(`Unexpected property.requirement`)
      }
      if (property.type.isBoolean) {
        this.b(`else if (typeof val !== "boolean") {`, `}`, () => {
          this.p(
            `throw new Error("Constructor property \\"${property.fullName}\\" is expected to be a boolean")`
          )
        })
      }
      if (property.type.isString) {
        this.b(`else if (typeof val !== "string") {`, `}`, () => {
          this.p(
            `throw new Error("Constructor property \\"${property.fullName}\\" is expected to be a string")`
          )
        })
      }
      if (property.type.isNumber) {
        this.b(`else if (typeof val !== "number") {`, `}`, () => {
          this.p(
            `throw new Error("Constructor property \\"${property.fullName}\\" is expected to be a number")`
          )
        })
      }
      if (property.type.isDate) {
        this.b(`else if (!(val instanceof Date)) {`, `}`, () => {
          this.p(
            `throw new Error("Constructor property \\"${property.fullName}\\" is expected to be a Date")`
          )
        })
      }
      this.b(`else {`, `}`, () => {
        this.p(`this._${property.name} = val`)
      })
    })
  }

  generateConstructorValueSource(property: IM.Property): string {
    if (property.auto == null) {
      return `props.${property.name}`
    } else {
      switch (property.auto) {
        case "auto":
          return `__model.config.entities.${this.entity.fullName}.auto.${property.name}(props, this)`
        case "auto-increment":
          return `__model.generateAutoIncrement()`
        case "auto-uuid":
          return `__model.generateAutoUuid()`
        case "auto-shortuuid":
          return `__model.generateAutoShortuuid()`
        case "auto-date":
          return `__model.generateAutoDate()`
      }
    }
  }

  generateRemoveFromIndexes() {
    this.b(`override __removeFromIndexes() {`, `}`, () => {
      this.p(`super.__removeFromIndexes()`)
      for (const index of this.entity.declaredIndexes) {
        if (index.aliasToSibling == null) {
          const indexPath = `this.__model.entities.${index.declaringEntity.fullName}.${index.name}`
          this.p(`${indexPath}.removeEntity(this)`)
        }
      }
    })
  }

  generateAddToIndexes() {
    this.b(`override __addToIndexes() {`, `}`, () => {
      this.p(`super.__addToIndexes()`)
      for (const index of this.entity.declaredIndexes) {
        if (index.aliasToSibling == null) {
          const indexPath = `this.__model.entities.${index.declaringEntity.fullName}.${index.name}`
          this.p(`${indexPath}.addEntity(this)`)
        }
      }
    })
  }

  generateProperties() {
    // Generate the fields, getters and setters
    for (const property of this.entity.declaredProperties) {
      this.p()
      this.p(`//--------------------------------------------------`)
      if (property.computed) {
        this.p(`// Computed property ${property.name}`)
        this.p()
        this.generateComputedPropertyFields(property)
        this.p()
        this.generateComputedPropertyGetter(property)
        this.p()
        this.generateComputedPropertySetter(property)
        this.p()
        this.generatePropertyValueSupplier(property)
      } else if (property.mutable) {
        this.p(`// Property ${property.name}`)
        this.p()
        this.generatePropertyFields(property)
        this.p()
        this.generatePropertyGetter(property)
        this.p()
        this.generatePropertySetter(property)
        this.p()
        this.generatePropertyValueSupplier(property)
      } else {
        this.p(`// Immutable property ${property.name}`)
        this.p()
        this.generatePropertyFields(property)
        this.p()
        this.generatePropertyGetter(property)
        this.p()
        this.generatePropertyErrorSetter(property)
      }
    }
  }

  generatePropertyFields(property: IM.Property) {
    const fullTypeStr = this.generatePropertyFullType(property)
    this.p(`_${property.name}: ${fullTypeStr}`)
    if (property.mutable) {
      const irt = this.IRTImport
      this.p(
        `_${property.name}ValueSupplier: ${irt}.ValueSupplier | null = null`
      )
    }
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
      this.p(`return this._${property.name}`)
    })
  }

  generatePropertySetter(property: IM.Property) {
    const nullableClause = property.requirement == "nullable" ? " | null" : ""
    const typeStr = this.generateType(property.type)
    const name = property.name
    this.b(`set ${name}(value: ${typeStr}${nullableClause}) {`, `}`, () => {
      this.p(`this.__checkRemoved()`)
      this.b(`if (value !== this._${name}) {`, `}`, () => {
        // Only call removeFrom/addTo...Indexes if there are indexes
        // that actually depend on this property
        if (property.hasDependentIndexes) {
          this.b(`this.__model.withTransaction(t => {`, `})`, () => {
            this.b(
              `this._whileUpdating${property.name}Indexes(()=>{`,
              `})`,
              () => {
                this.p(`this._${name} = value`)
              }
            )
          })
        } else {
          this.p(`this._${name} = value`)
        }
        this.p(`this._notify${name}ValueSupplier()`)
      })
    })
  }

  generatePropertyErrorSetter(property: IM.Property) {
    const nullableClause = property.requirement == "nullable" ? " | null" : ""
    const typeStr = this.generateType(property.type)
    const name = property.name
    this.b(`set ${name}(value: ${typeStr}${nullableClause}) {`, `}`, () => {
      this.p(
        `throw new Error("Cannot assign to property ${property.fullName} since it has not been marked as mutable in the schema")`
      )
    })
  }

  generatePropertyIndexUpdaters() {
    // Generate the index updating methods (removeFrom, addTo), which
    // will be called by the setters.  This needs to be done for all
    // properties, not just the ones declared in this entity.  That's
    // because this entity might declare new indexes that use the
    // property, that the superclasses might not know about.
    for (const property of this.entity.properties) {
      if (
        (property.mutable || property.computed) &&
        ((property.hasDependentIndexes &&
          property.declaringEntity === this.entity) ||
          // The property might be declared in a superclass, but this
          // entity declares new indexes that involve this property
          property.hasDependentIndexesForEntity(this.entity))
      ) {
        this.p()
        this.generateRemoveFromPropertyIndexes(property)
        this.p()
        this.generateAddToPropertyIndexes(property)
        this.p()
        this.generateWhileUpdatingPropertyIndexes(property)
      }
    }
  }

  generateRemoveFromPropertyIndexes(property: IM.Property) {
    this.b(`_removeFrom${property.name}Indexes() {`, `}`, () => {
      if (property.declaringEntity !== this.entity) {
        this.p(`super._removeFrom${property.name}Indexes()`)
      }
      // Just do the indexes declared in this entity
      const indexes = property.indexesAccessibleBy(this.entity)
      for (const index of indexes) {
        const indexPath = this.entityIndexPath(index)
        this.p(`${indexPath}.removeEntity(this)`)
      }
    })
  }

  generateAddToPropertyIndexes(property: IM.Property) {
    this.b(`_addTo${property.name}Indexes() {`, `}`, () => {
      if (property.declaringEntity !== this.entity) {
        this.p(`super._addTo${property.name}Indexes()`)
      }
      // Just do the indexes declared in this entity
      const indexes = property.indexesAccessibleBy(this.entity)
      for (const index of indexes) {
        const indexPath = this.entityIndexPath(index)
        this.p(`${indexPath}.addEntity(this)`)
      }
    })
  }

  generateWhileUpdatingPropertyIndexes(property: IM.Property) {
    const declEntity = property.declaringEntity
    const declEntityName =
      declEntity === this.entity
        ? `${declEntity.name}Impl`
        : this.importFrom(
            Filenames.entityImpl(declEntity),
            `${declEntity.name}Impl`
          )

    this.b(`_whileUpdating${property.name}Indexes(f:()=>void) {`, `}`, () => {
      // Just do the indexes declared in this entity
      const indexes = property.indexesAccessibleBy(this.entity)
      for (let i = 0; i < indexes.length; i++) {
        const index = indexes[i]!
        const indexName = index.name
        const indexPrefix = this.importAllFrom(
          Filenames.entityIndexImpl(index.declaringEntity, index),
          indexName
        )
        this.p(`const oldInclude${i} = ${indexPrefix}.shouldInclude(this)`)
        this.p(
          `const oldKeyStruct${i} = oldInclude${i} ? {key: ${indexPrefix}.toKey(this)} : null`
        )
      }
      if (property.declaringEntity !== this.entity) {
        this.p(`super._whileUpdating${property.name}Indexes(f)`)
      } else {
        this.p(`f()`)
      }
      for (let i = 0; i < indexes.length; i++) {
        const index = indexes[i]!
        const indexName = index.name
        const indexPrefix = this.importAllFrom(
          Filenames.entityIndexImpl(index.declaringEntity, index),
          indexName
        )
        this.p(`const newInclude${i} = ${indexPrefix}.shouldInclude(this)`)
        this.p(
          `const newKeyStruct${i} = newInclude${i} ? {key: ${indexPrefix}.toKey(this)} : null`
        )
      }
      for (let i = 0; i < indexes.length; i++) {
        const index = indexes[i]!
        const indexPath = this.entityIndexPath(index)
        this.p(
          `${indexPath}.updateEntity(this, oldKeyStruct${i}, oldInclude${i}, newKeyStruct${i}, newInclude${i})`
        )
      }
    })
  }

  generateComputedPropertyFields(property: IM.Property) {
    const fullTypeStr = this.generatePropertyFullType(property)
    const irt = this.IRTImport
    this.p(`_${property.name}: ${fullTypeStr} | undefined = undefined`)
    this.p(`_${property.name}Valid = false`)
    this.p(`_${property.name}Computing = false`)
    this.p(`_${property.name}ValueConsumer: ${irt}.ValueConsumer | null = null`)
    this.p(`_${property.name}ValueSupplier: ${irt}.ValueSupplier | null = null`)
  }

  generateComputedPropertyGetter(property: IM.Property) {
    const fullTypeStr = this.generatePropertyFullType(property)
    const name = property.name
    this.b(`get ${name}(): ${fullTypeStr} {`, `}`, () => {
      this.b(`if (!this._${name}Valid) {`, `}`, () => {
        this.p(`this._compute${name}()`)
      })
      this.b(`if (this._${name} === undefined) {`, `}`, () => {
        this.p(
          `throw new Error("Assertion failed: value not expected to be undefined")`
        )
      })
      this.p(`return this._${name}`)
    })
    this.p()
    this.b(`_compute${name}() {`, `}`, () => {
      this.b(`if (this._${name}ValueConsumer == null) {`, `}`, () => {
        const irt = this.IRTImport
        this.p(
          `this._${name}ValueConsumer = new ${irt}.ValueConsumer(()=>this._on${name}DependencyChanged())`
        )
      })
      this.b(`if (this._${name}Computing) {`, `}`, () => {
        this.p(
          `throw new Error("Circular dependency detected for computed property ${property.fullName}")`
        )
      })
      this.p(`this._${name}Computing = true`)
      this.b(
        `const newValue = this.__model.withValueConsumer(this._${name}ValueConsumer, () => {`,
        `})`,
        () => {
          this.p(
            `return this.__model.config.entities.${this.entity.fullName}.computed.${name}(this)`
          )
        }
      )
      this.p(`this._${name}Computing = false`)
      this.p(`this._${name}Valid = true`)
      this.p(`this._set${name}(newValue)`)
      this.p(`return this._${name}`)
    })
    this.p()
    this.b(`_on${name}DependencyChanged() {`, `}`, () => {
      this.b(`if (this._${name}Valid) {`, `}`, () => {
        this.p(`this._${name}Valid = false`)
        this.p(`this._${name} = undefined`)

        // If there are any indexes depending on this property, then
        // queue up a post-transaction step to recompute the value
        if (property.indexes.length > 0) {
          this.p(`// There are indexes that depend on this comoputed value, so`)
          this.p(`// recompute it at the end of the current action`)
          this.p(
            `this.__model.addPostTransactionStep(()=>this._compute${name}())`
          )
        }
      })
    })
  }

  generateComputedPropertySetter(property: IM.Property) {
    const fullTypeStr = this.generatePropertyFullType(property)
    const name = property.name
    this.b(`_set${name}(value: ${fullTypeStr}) {`, `}`, () => {
      this.b(`if (!this.__removed && value !== this._${name}) {`, `}`, () => {
        // Only call removeFrom/addTo...Indexes if there are indexes
        // that actually depend on this property
        if (property.hasDependentIndexes) {
          this.b(`this.__model.withTransaction(t => {`, `})`, () => {
            this.b(`if (this.__addedToIndexes) {`, `}`, () => {
              this.p(`this._removeFrom${name}Indexes()`)
              this.p(`this._${name} = value`)
              this.p(`this._addTo${name}Indexes()`)
            })
            this.b(`else {`, `}`, () => {
              this.p(`this._${name} = value`)
            })
          })
        } else {
          this.p(`this._${name} = value`)
        }
        this.p(`this._notify${name}ValueSupplier()`)
      })
    })
  }

  generatePropertyValueSupplier(property: IM.Property) {
    const name = property.name
    this.b(`_notify${name}ValueSupplier() {`, `}`, () => {
      this.b(`if (this._${name}ValueSupplier != null) {`, `}`, () => {
        this.p(`this._${name}ValueSupplier.notifyValueChanged()`)
      })
    })
  }

  generateRelationships() {
    for (const relationship of this.entity.declaredRelationships) {
      this.p()
      this.generateRelationship(relationship)
    }
  }

  generateRelationship(relationship: IM.Relationship) {
    this.generateRelationshipGetter(relationship)
    if (relationship.isSettable) {
      this.p()
      this.generateRelationshipSetter(relationship)
    }
  }

  generateRelationshipGetter(relationship: IM.Relationship) {
    const typeStr = this.generateRelationshipTypeStr(relationship)
    this.b(`get ${relationship.name}(): ${typeStr} {`, `}`, () => {
      this.generateRelationshipIndexAndKey(relationship)

      if (relationship.isManyType) {
        this.p(`const ret = index.tryGet(key)`)
        this.b(`if (ret == null) {`, `}`, () => {
          this.p(`return index.createSubindexes(key)`)
        })
        this.p(`return ret`)
      } else if (!relationship.optional) {
        this.p(`const ret = index.get(key)`)
        this.b(`if (ret == null) {`, `}`, () => {
          // FIXME - better error message?
          this.p(
            `throw new Error("Assertion failed - value is not expected to be null: \${value}")`
          )
        })
        this.p(`return ret`)
      } else {
        this.p(`return index.tryGet(key)`)
      }
    })
  }

  generateRelationshipIndexAndKey(relationship: IM.Relationship) {
    const index = relationship.index
    const indexPath = this.entityIndexPath(index)
    const keyType = this.importFrom(
      Filenames.entityIndexImpl(index.declaringEntity, index),
      `IndexKey`
    )
    const keyProps = relationship.relationshipKey

    // If any of the keyProps are optional on the entity, then we need
    // to check them for null
    const nullableKeyProps = keyProps.filter(
      (p) => p.ourProperty.requirement === "nullable"
    )
    if (nullableKeyProps.length > 0) {
      const nullCheck = nullableKeyProps
        .map((p) => `this.${p.ourProperty.name} == null`)
        .join(" | ")
      this.b(`if(${nullCheck}) {`, `}`, () => {
        this.p(`return null`)
      })
    }

    this.p(`const index = ${indexPath}`)

    if (keyProps.length === 1) {
      const keyProp = keyProps[0]!
      this.p(`const key: ${keyType} = this.${keyProp.ourProperty.name}`)
    } else {
      this.b(`const key: ${keyType} = {`, `}`, () => {
        for (const keyProp of keyProps) {
          this.p(
            `${keyProp.otherProperty.name}: this.${keyProp.ourProperty.name},`
          )
        }
      })
    }
  }

  generateRelationshipSetter(relationship: IM.Relationship) {
    const typeStr = this.generateRelationshipTypeStr(relationship)
    this.b(`set ${relationship.name}(entity: ${typeStr}) {`, `}`, () => {
      // If this is an owned relationship, remove the existing value
      if (relationship.isOwning) {
        this.p(`// This is an owned relationship, so remove any existing value`)
        this.generateRelationshipIndexAndKey(relationship)
        this.p(`const existing = index.tryGet(key)`)
        this.b(`if (existing != null && existing !== entity) {`, `}`, () => {
          this.p(`existing.remove()`)
        })
        this.p()
      }
      const keyProps = relationship.relationshipKey
      for (const keyProp of keyProps) {
        if (relationship.isHas) {
          this.p(
            `entity.${keyProp.otherProperty.name} = this.${keyProp.ourProperty.name}`
          )
        } else {
          if (relationship.optional) {
            this.p(
              `this.${keyProp.ourProperty.name} = (entity == null) ? null : entity.${keyProp.otherProperty.name}`
            )
          }
        }
      }
    })
  }

  generateRemoveCascades() {
    this.b(`override __removeCascades(): void {`, `}`, () => {
      this.p(`super.__removeCascades()`)
      for (const r of this.entity.declaredRelationships) {
        switch (r.relationshipType) {
          case "owns-many":
            this.b(`{`, `}`, () => {
              this.p(`const items = this.${r.name}.entitiesArray`)
              this.b(`for(const item of items) {`, `}`, () => {
                this.p(`item.remove()`)
              })
            })
            break
          case "owns-one":
            this.b(`{`, `}`, () => {
              this.p(`const item = this.${r.name}`)
              this.b(`if (item != null) {`, `}`, () => {
                this.p(`item.remove()`)
              })
            })
            break
        }
      }
    })
  }

  generateToJson() {
    const jsonNames = [this.entity, ...this.entity.descendants]
      .map((e) => this.importFrom(Filenames.entity(e), `${e.name}Json`))
      .join(" | ")
    this.b(`toJSON(): ${jsonNames} {`, `}`, () => {
      this.b(`return {`, `}`, () => {
        if (this.entity.extendsEntity != null) {
          this.p(`...super.toJSON(),`)
        }
        this.p(`"@type": "${this.entity.fullName}",`)
        for (const property of this.entity.declaredProperties) {
          if (!property.computed) {
            this.p(`${property.name}: this.${property.name},`)
          }
        }
      })
    })
  }
}
