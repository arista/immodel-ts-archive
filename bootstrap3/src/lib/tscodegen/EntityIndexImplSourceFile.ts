import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntityIndexImplSourceFile extends SourceFile {
  entityName: string

  constructor(public entity: IM.Entity, public namedIndex: IM.NamedIndex) {
    super(
      "EntityIndexImplSourceFile.ts",
      Filenames.entityIndexImpl(entity, namedIndex)
    )
    this.entityName = this.importFrom(
      Filenames.entityImpl(entity),
      `${entity.name}Impl`
    )
  }

  doGenerate() {
    const irt = this.IRTImport
    this.b(`export class ${this.namedIndex.name}Impl {`, `}`, () => {
      this.generateAddEntity()
      this.p()
      this.generateRemoveEntity()
      this.p()
      this.generateUpdateEntity()
    })
    this.p()
    this.generateShouldInclude(this.namedIndex.index)
    this.p()
    if (this.namedIndex.index instanceof IM.KeyedIndex) {
      this.generateKey(this.namedIndex.index)
    }
  }

  generateAddEntity() {
    this.p(`// FIXME - temporary implementation`)
    if (this.namedIndex.index instanceof IM.KeyedIndex) {
      this.b(`addEntity(entity: ${this.entityName}, key: Key) {`, `}`, () => {})
    } else {
      this.b(`addEntity(entity: ${this.entityName}) {`, `}`, () => {})
    }
  }

  generateRemoveEntity() {
    this.p(`// FIXME - temporary implementation`)
    if (this.namedIndex.index instanceof IM.KeyedIndex) {
      this.b(
        `removeEntity(entity: ${this.entityName}, key: Key) {`,
        `}`,
        () => {}
      )
    } else {
      this.b(`removeEntity(entity: ${this.entityName}) {`, `}`, () => {})
    }
  }

  generateUpdateEntity() {
    this.p(`// FIXME - temporary implementation`)
    if (this.namedIndex.index instanceof IM.KeyedIndex) {
      this.b(
        `updateEntity(entity: ${this.entityName}, oldShouldInclude: boolean, oldKey: Key, newShouldInclude: boolean, newKey: Key) {`,
        `}`,
        () => {}
      )
    } else {
      this.b(
        `updateEntity(entity: ${this.entityName}, oldShouldInclude: boolean, newShouldInclude: boolean) {`,
        `}`,
        () => {}
      )
    }
  }

  generateShouldInclude(index: IM.Index) {
    this.b(
      `export function shouldInclude(entity: ${this.entityName}): boolean {`,
      `}`,
      () => {
        if (index instanceof IM.KeyedIndex) {
          for (const p of index.keyProperties) {
            const {property, includeNull} = p
            if (property.requirement == "nullable" && !includeNull) {
              this.p(
                `if (${this.propertyValue(property)} == null) return false`
              )
            }
          }
          this.generateShouldIncludeDefault(index)
        } else {
          this.generateShouldIncludeDefault(index)
        }
      }
    )
  }

  generateShouldIncludeDefault(index: IM.Index) {
    if (index.filter == null) {
      this.p(`return true`)
    } else {
      this.p(`return ${this.filterExpression(index.filter)}`)
    }
  }

  filterExpression(filter: IM.IndexFilter): string {
    if (filter instanceof IM.OrIndexFilter) {
      return `(${filter.expressions
        .map((e) => this.filterExpression(e))
        .join(" || ")})`
    } else if (filter instanceof IM.AndIndexFilter) {
      return `(${filter.expressions
        .map((e) => this.filterExpression(e))
        .join(" && ")})`
    } else if (filter instanceof IM.NotIndexFilter) {
      return `!${this.filterExpression(filter.expression)}`
    } else if (filter instanceof IM.PropertyIndexFilter) {
      return this.propertyValue(filter.property)
    } else {
      throw new Error(`Unexpected IndexFilter type`)
    }
  }

  generateKey(index: IM.KeyedIndex) {
    if (index.unique) {
      this.generateUniqueKey(index)
    } else {
      this.generateManyKey(index)
    }
  }

  generateUniqueKey(index: IM.KeyedIndex) {
    this.generateIndexKey(index)
    this.p()
    this.p(`export type Key = IndexKey`)
    this.p()
    this.b(
      `export function toKey(entity: ${this.entityName}): Key {`,
      `}`,
      () => {
        this.p(`return toIndexKey(entity)`)
      }
    )
  }

  generateManyKey(index: IM.KeyedIndex) {
    this.generateIndexKey(index)
    this.p()
    this.b(`export interface SubindexKeys {`, `}`, () => {
      for (const subindex of index.subindexes) {
        if (subindex.index instanceof IM.KeyedIndex) {
          const subindexFile = Filenames.entityIndexImpl(this.entity, subindex)
          const subindexKeyName = this.importFrom(
            subindexFile,
            `Key`,
            `${subindex.name}Key`
          )
          this.p(`${subindex.name}: ${subindexKeyName}`)
        }
      }
    })
    this.p()
    this.b(
      `function toSubindexKeys(entity: ${this.entityName}): SubindexKeys {`,
      `}`,
      () => {
        this.b(`return {`, `}`, () => {
          for (const subindex of index.subindexes) {
            if (subindex.index instanceof IM.KeyedIndex) {
              const subindexFile = Filenames.entityIndexImpl(
                this.entity,
                subindex
              )
              const toSubindexKeyName = this.importFrom(
                subindexFile,
                `toKey`,
                `${subindex.name}toKey`
              )
              this.p(`${subindex.name}: ${toSubindexKeyName}(entity),`)
            }
          }
        })
      }
    )
    this.p()
    this.b(`export interface Key {`, `}`, () => {
      this.p(`indexKey: IndexKey`)
      this.p(`subindexKeys: SubindexKeys`)
    })
    this.p()
    this.b(
      `export function toKey(entity: ${this.entityName}): Key {`,
      `}`,
      () => {
        this.b(`return {`, `}`, () => {
          this.p(`indexKey: toIndexKey(entity),`)
          this.p(`subindexKeys: toSubindexKeys(entity),`)
        })
      }
    )
  }

  generateIndexKey(index: IM.KeyedIndex) {
    const keyProperties = index.keyProperties
    if (keyProperties.length === 1) {
      const p = keyProperties[0]
      this.p(`export type IndexKey = ${this.keyPropertyType(p)}`)
      this.p()
      this.b(
        `function toIndexKey(entity: ${this.entityName}): IndexKey {`,
        `}`,
        () => {
          this.p(`return ${this.keyPropertyValue(p)}`)
        }
      )
    } else {
      this.b(`export interface IndexKey {`, `}`, () => {
        for (const p of keyProperties) {
          this.p(`${p.property.name}: ${this.keyPropertyType(p)}`)
        }
      })
      this.p()
      this.b(
        `function toIndexKey(entity: ${this.entityName}): IndexKey {`,
        `}`,
        () => {
          this.b(`return {`, `}`, () => {
            for (const p of keyProperties) {
              this.p(`${p.property.name}: ${this.keyPropertyValue(p)},`)
            }
          })
        }
      )
    }
  }

  keyPropertyType(keyProperty: IM.KeyProperty) {
    const {property, includeNull} = keyProperty
    const nullable = property.requirement == "nullable" && includeNull
    return `${this.generateType(property.type)}${nullable ? ` | null` : ``}`
  }

  keyPropertyValue(keyProperty: IM.KeyProperty) {
    const irt = this.IRTImport
    const {property, includeNull} = keyProperty
    if (property.requirement == "nullable" && !includeNull) {
      return `${irt}.assertNonNull(${this.propertyValue(property)})`
    } else {
      return `${this.propertyValue(property)}`
    }
  }

  propertyValue(property: IM.Property) {
    return `entity.${property.name}`
  }
}
