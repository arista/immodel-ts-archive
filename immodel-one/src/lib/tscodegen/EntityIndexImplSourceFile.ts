import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntityIndexImplSourceFile extends SourceFile {
  entityName: string
  modelName: string

  constructor(
    public entity: IM.Entity,
    public namedIndex: IM.NamedIndex,
    model: IM.Model
  ) {
    super(
      "EntityIndexImplSourceFile.ts",
      Filenames.entityIndexImpl(entity, namedIndex),
      model
    )
    this.entityName = this.importFrom(
      Filenames.entityImpl(entity),
      `${entity.name}Impl`
    )
    this.modelName = this.importFrom(Filenames.model, "Model")
  }

  doGenerate() {
    this.reserveName(`${this.namedIndex.name}Impl`)
    this.reserveName(`${this.namedIndex.name}ImplConfig`)
    this.reserveName(`FixedKeys`)
    this.reserveName(`IndexValueImpl`)
    this.reserveName(`IndexValueFixedKeys`)

    this.generateCreate()
    this.p()
    this.generateConfig()
    this.p()

    const index = this.namedIndex.index
    const irt = this.IRTImport
    const baseClass = this.indexBaseClass
    const iface = this.importFrom(
      Filenames.entityIndex(this.entity, this.namedIndex),
      `${this.namedIndex.name}Index`
    )
    this.b(
      `export class ${this.namedIndex.name}Impl extends ${baseClass} implements ${iface} {`,
      `}`,
      () => {
        if (this.namedIndex.isDefaultSubindex) {
          this.generateSiblingSubindexes()
          this.p()
        }
        this.generateConstructor()
        if (this.namedIndex.isDefaultSubindex) {
          this.generateSiblingGetters()
        }
      }
    )
    this.p()
    this.generateShouldIncludeFunction(index)
    if (index instanceof IM.KeyedIndex) {
      this.p()
      if (index instanceof IM.MapIndex) {
        this.generateMapKey(index)
        this.p()
      }
      this.generateKey(index)
    }
    if (this.namedIndex instanceof IM.SubIndex) {
      this.p()
      this.generateFixedKeys(this.namedIndex)
    }
    if (index instanceof IM.KeyedIndex && !index.unique) {
      this.p()
      this.generateIndexValueFixedKeys()
      this.p()
      this.generateIndexValueClass()
    }
  }

  generateCreate() {
    const irt = this.IRTImport
    const fixedKeysDecl =
      this.namedIndex instanceof IM.SubIndex ? `, fixedKeys: FixedKeys` : ``
    const fixedKeysArg =
      this.namedIndex instanceof IM.SubIndex ? `, fixedKeys` : ``
    this.b(
      `export function create${this.namedIndex.name}Impl(model: ${this.modelName}, context: ${irt}.indexes.IndexImplContext${fixedKeysDecl}) {`,
      `}`,
      () => {
        this.p(
          `const config = new ${this.namedIndex.name}ImplConfig(model, context${fixedKeysArg})`
        )
        this.p(`return new ${this.namedIndex.name}Impl(config)`)
      }
    )
  }

  generateConfig() {
    const index = this.namedIndex.index
    const irt = this.IRTImport
    const baseClass = this.indexConfigBaseClass
    const fixedKeysDecl =
      this.namedIndex instanceof IM.SubIndex
        ? ", public fixedKeys: FixedKeys"
        : ""
    this.b(
      `class ${this.namedIndex.name}ImplConfig implements ${baseClass} {`,
      `}`,
      () => {
        this.b(
          `constructor(public model: ${this.modelName}, public context: ${irt}.indexes.IndexImplContext${fixedKeysDecl}) {`,
          `}`,
          () => {}
        )
        this.p()
        this.generateConfigShouldInclude(index)
        this.p()
        this.generateConfigAdd(index)
        if (index instanceof IM.KeyedIndex) {
          this.p()
          this.generateConfigToKey(index)
          if (index instanceof IM.MapIndex) {
            this.p()
            this.generateConfigToMapKey(index)
            this.p()
            this.generateConfigFromMapKey(index)
          }
          if (index instanceof IM.SortIndex) {
            this.p()
            this.generateConfigCompareKeys(index)
          }
          if (!index.unique) {
            this.p()
            this.generateConfigToIKey()
            this.p()
            this.generateConfigIkeysEqual(index)
            this.p()
            this.generateConfigCreateSubindexes(index)
            this.p()
            this.generateConfigAddEntityToSubindexes(index)
            this.p()
            this.generateConfigRemoveEntityFromSubindexes(index)
            this.p()
            this.generateConfigEntityKeyChangedInSubindexes(index)
            this.p()
            this.generateConfigAreSubindexesEmpty(index)
            this.p()
            this.generateConfigGetSubindexesEntities(index)
          }
        }
      }
    )
  }

  generateConfigShouldInclude(index: IM.Index) {
    this.b(`shouldInclude(entity: ${this.entityName}): boolean {`, `}`, () => {
      if (index instanceof IM.KeyedIndex) {
        for (const p of index.keyProperties) {
          const {property, includeNull} = p
          if (property.requirement == "nullable" && !includeNull) {
            this.p(`if (${this.propertyValue(property)} == null) return false`)
          }
        }
        this.generateShouldIncludeDefault(index)
      } else {
        this.generateShouldIncludeDefault(index)
      }
    })
  }

  generateConfigAdd(index: IM.Index) {
    const indexTypesFile = Filenames.entityIndex(this.entity, this.namedIndex)
    const addable = this.importFrom(indexTypesFile, `Addable`)
    const addableEntity = this.importFrom(
      Filenames.entity(this.entity),
      `${this.entity.name}`
    )
    const addableProps = this.importFrom(
      indexTypesFile,
      `${this.entity.name}AddProps`
    )
    this.b(`add(entity: ${addable}): ${addableEntity} {`, `}`, () => {
      if (this.areAllFixedKeyPropertiesMutable(this.namedIndex)) {
        this.b(`if (this._isAddableEntity(entity)) {`, `}`, () => {
          this.p(`return this._addEntity(entity)`)
        })
        this.b(`else {`, `}`, () => {
          this.p(`return this._addFromProps(entity)`)
        })
      } else {
        this.p(`return this._addFromProps(entity)`)
      }
    })
    this.p()
    this.b(
      `_isAddableEntity(entity: ${addable}): entity is ${addableEntity} {`,
      `}`,
      () => {
        this.p(`// Distinguish between the entity and props cases by`)
        this.p(`// looking for the presence of the remove() method, which`)
        this.p(`// will always be present only on the entity`)
        this.p(`return typeof (entity as any).remove === "function"`)
      }
    )
    this.p()
    this.b(
      `_addEntity(entity: ${addableEntity}): ${addableEntity} {`,
      `}`,
      () => {
        if (this.namedIndex instanceof IM.SubIndex) {
          this.generateEntityFixedKeyAssignments(this.namedIndex.parentIndex)
        } else {
          this.p(
            `// This is a top-level index, so adding an existing entity to it has no effect`
          )
        }
        this.p(`return entity`)
      }
    )
    this.p()
    this.b(
      `_addFromProps(props: ${addableProps}): ${addableEntity} {`,
      `}`,
      () => {
        const constructPropsName = this.importFrom(
          Filenames.entity(this.entity),
          `${this.entity.name}ConstructProps`
        )
        this.b(`const constructProps: ${constructPropsName} = {`, `}`, () => {
          this.p(`...props,`)
          if (this.namedIndex instanceof IM.SubIndex) {
            this.p(`...this.fixedKeys,`)
          }
        })
        this.p(
          `const instance = this.model.entities.${this.entity.fullName}.add(constructProps)`
        )
        this.p(`return instance`)
      }
    )
  }

  generateEntityFixedKeyAssignments(namedIndex: IM.NamedIndex) {
    if (namedIndex instanceof IM.SubIndex) {
      this.generateEntityFixedKeyAssignments(namedIndex.parentIndex)
    }
    if (namedIndex.index instanceof IM.KeyedIndex) {
      for (const keyProp of namedIndex.index.keyProperties) {
        const name = keyProp.property.name
        this.p(`entity.${name} = this.fixedKeys.${name}`)
      }
    }
  }

  generateShouldIncludeDefault(index: IM.Index) {
    if (index.filter == null) {
      this.p(`return true`)
    } else {
      this.p(`return ${this.filterExpression(index.filter)}`)
    }
  }

  generateConfigToKey(index: IM.KeyedIndex) {
    this.b(`toKey(entity: ${this.entityName}): Key {`, `}`, () => {
      this.p(`return toKey(entity)`)
    })
  }

  generateConfigToMapKey(index: IM.MapIndex) {
    this.b(`toMapKey(key: IndexKey): MapKey {`, `}`, () => {
      this.p(`return toMapKey(key)`)
    })
  }

  generateConfigFromMapKey(index: IM.MapIndex) {
    this.b(`fromMapKey(mapKey: MapKey): IndexKey {`, `}`, () => {
      this.p(`return fromMapKey(mapKey)`)
    })
  }

  generateConfigToIKey() {
    this.b(`toIKey(key: Key): IndexKey {`, `}`, () => {
      this.p(`return key.indexKey`)
    })
  }

  generateConfigIkeysEqual(index: IM.KeyedIndex) {
    const irt = this.IRTImport
    this.b(`ikeysEqual(key1: IndexKey, key2: IndexKey): boolean {`, `}`, () => {
      if (index.keyProperties.length === 1) {
        this.b(`if (key1 !== key2) {`, `}`, () => {
          this.p(`return false`)
        })
      } else {
        for (const property of index.keyProperties) {
          const name = property.property.name
          this.b(`if (key1.${name} !== key2.${name}) {`, `}`, () => {
            this.p(`return false`)
          })
        }
      }
      this.p(`return true`)
    })
  }

  generateConfigCreateSubindexes(index: IM.KeyedIndex) {
    const irt = this.IRTImport
    const subindex = index.defaultSubindex
    const subindexFile = Filenames.entityIndexImpl(this.entity, subindex)
    const createIndexName = this.importFrom(
      subindexFile,
      `create${subindex.name}Impl`
    )
    const fixedKeysName = this.importFrom(subindexFile, `FixedKeys`)
    this.b(
      `createSubindexes(context: ${irt}.indexes.IndexImplContext, ikey: IndexKey): ${this.defaultSubindexesClass} {`,
      `}`,
      () => {
        this.p(`// Convert parent fixedKeys + ikey to subindex fixedKeys`)
        this.b(`const fixedKeys: ${fixedKeysName} = {`, `}`, () => {
          if (this.namedIndex instanceof IM.SubIndex) {
            this.p(`...this.fixedKeys,`)
          }
          if (this.namedIndex.index instanceof IM.KeyedIndex) {
            const keyProperties = this.namedIndex.index.keyProperties
            if (keyProperties.length === 1) {
              const keyProp = keyProperties[0]!
              const name = keyProp.property.name
              this.p(`${name}: ikey,`)
            } else {
              for (const keyProp of keyProperties) {
                const name = keyProp.property.name
                this.p(`${name}: ikey.${name},`)
              }
            }
          }
        })
        this.p(`return ${createIndexName}(this.model, context, fixedKeys)`)
      }
    )
  }

  generateConfigAddEntityToSubindexes(index: IM.KeyedIndex) {
    this.b(
      `addEntityToSubindexes(entity: ${this.entity.name}Impl, key: Key, subindexes: ${this.defaultSubindexesClass}): number {`,
      `}`,
      () => {
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            if (!subindex.isDefault) {
              if (subindex.index instanceof IM.KeyedIndex) {
                this.p(
                  `subindexes.${subindex.name}.addEntityWithKey(entity, key.subindexKeys.${subindex.name})`
                )
              } else {
                this.p(`subindexes.${subindex.name}.addEntity(entity)`)
              }
            }
          }
        }
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            if (subindex.isDefault) {
              if (subindex.index instanceof IM.KeyedIndex) {
                this.p(
                  `return subindexes.addEntityWithKey(entity, key.subindexKeys.${subindex.name})`
                )
              } else {
                this.p(`return subindexes.addEntity(entity)`)
              }
            }
          }
        }
      }
    )
  }

  generateConfigRemoveEntityFromSubindexes(index: IM.KeyedIndex) {
    this.b(
      `removeEntityFromSubindexes(entity: ${this.entity.name}Impl, key: Key, subindexes: ${this.defaultSubindexesClass}): number {`,
      `}`,
      () => {
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            if (!subindex.isDefault) {
              if (subindex.index instanceof IM.KeyedIndex) {
                this.p(
                  `subindexes.${subindex.name}.removeEntityWithKey(entity, key.subindexKeys.${subindex.name})`
                )
              } else {
                this.p(`subindexes.${subindex.name}.removeEntity(entity)`)
              }
            }
          }
        }
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            if (subindex.isDefault) {
              if (subindex.index instanceof IM.KeyedIndex) {
                this.p(
                  `return subindexes.removeEntityWithKey(entity, key.subindexKeys.${subindex.name})`
                )
              } else {
                this.p(`return subindexes.removeEntity(entity)`)
              }
            }
          }
        }
      }
    )
  }

  generateConfigEntityKeyChangedInSubindexes(index: IM.KeyedIndex) {
    this.b(
      `entityKeyChangedInSubindexes(entity: ${this.entity.name}Impl, oldKey: Key, newKey: Key, subindexes: ${this.defaultSubindexesClass}): number {`,
      `}`,
      () => {
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            if (!subindex.isDefault) {
              if (subindex.index instanceof IM.KeyedIndex) {
                this.p(
                  `subindexes.${subindex.name}.entityKeyChanged(entity, oldKey.subindexKeys.${subindex.name}, newKey.subindexKeys.${subindex.name})`
                )
              }
            }
          }
        }
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            if (subindex.isDefault) {
              if (subindex.index instanceof IM.KeyedIndex) {
                this.p(
                  `return subindexes.entityKeyChanged(entity, oldKey.subindexKeys.${subindex.name}, newKey.subindexKeys.${subindex.name})`
                )
              } else {
                this.p(`return 0`)
              }
            }
          }
        }
      }
    )
  }

  generateConfigAreSubindexesEmpty(index: IM.KeyedIndex) {
    this.b(
      `areSubindexesEmpty(subindexes: ${this.defaultSubindexesClass}): boolean {`,
      `}`,
      () => {
        for (const subindex of index.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            if (subindex.isDefault) {
              this.p(`if (!subindexes.isEmpty) return false`)
            } else {
              this.p(`if (!subindexes.${subindex.name}.isEmpty) return false`)
            }
          }
        }
        this.p(`return true`)
      }
    )
  }

  generateConfigGetSubindexesEntities(index: IM.KeyedIndex) {
    this.b(
      `getSubindexesEntities(subindexes: ${this.defaultSubindexesClass}): IterableIterator<${this.entity.name}> {`,
      `}`,
      () => {
        this.p(`return subindexes.entities`)
      }
    )
  }

  generateConfigCompareKeys(index: IM.SortIndex) {
    const irt = this.IRTImport
    this.b(
      `compareKeys(key1: IndexKey, key2: IndexKey): ${irt}.indexes.sorting.SortKeyOrdering {`,
      `}`,
      () => {
        for (const property of index.properties) {
          const isOnlyProperty = index.properties.length === 1
          this.b(`{`, `}`, () => {
            this.p(
              `const result = ${this.generateCompareKeyProperty(
                property,
                isOnlyProperty
              )}`
            )
            this.b(
              `if (result !== ${irt}.indexes.sorting.SortKeyOrdering.KEY1_EQUALS_KEY2) {`,
              `}`,
              () => {
                this.p(`return result`)
              }
            )
          })
        }
        this.p(`return ${irt}.indexes.sorting.SortKeyOrdering.KEY1_EQUALS_KEY2`)
      }
    )
  }

  generateSiblingSubindexes() {
    this.p(`// Other subindexes accessed through this default subindex`)
    for (const subindex of this.namedIndex.siblingImplSubindexes) {
      if (subindex.aliasToSibling == null) {
        const subindexFile = Filenames.entityIndexImpl(this.entity, subindex)
        const subindexClassName = this.importFrom(
          subindexFile,
          `${subindex.name}Impl`
        )
        this.p(`__${subindex.name}: ${subindexClassName}`)
      }
    }
  }

  generateConstructor() {
    const irt = this.IRTImport
    this.b(
      `constructor(config: ${this.namedIndex.name}ImplConfig) {`,
      `}`,
      () => {
        this.p(`super(config)`)
        if (this.namedIndex.isDefaultSubindex) {
          this.p()
          this.p(`// Other subindexes accessed through this default subindex`)
          for (const subindex of this.namedIndex.siblingImplSubindexes) {
            if (subindex.aliasToSibling == null) {
              const subindexFile = Filenames.entityIndexImpl(
                this.entity,
                subindex
              )
              const createIndexName = this.importFrom(
                subindexFile,
                `create${subindex.name}Impl`
              )
              this.p(
                `this.__${subindex.name} = ${createIndexName}(config.model, config.context, config.fixedKeys)`
              )
            }
          }
        }
      }
    )
  }

  generateSiblingGetters() {
    for (const subindex of this.namedIndex.siblingImplSubindexes) {
      this.p()
      this.b(`get ${subindex.name}() {`, `}`, () => {
        if (subindex.aliasToSibling == null) {
          this.p(`return this.__${subindex.name}`)
        } else {
          this.p(`return this.__${subindex.aliasToSibling.name}`)
        }
      })
    }
  }

  get indexBaseClass() {
    const irt = this.IRTImport
    const className = `${irt}.indexes.${this.indexBaseClassName}`
    const params = this.indexBaseClassParameters
    return `${className}<${params}>`
  }

  get indexBaseClassParameters() {
    const addable = this.importFrom(
      Filenames.entityIndex(this.entity, this.namedIndex),
      `Addable`
    )
    const index = this.namedIndex.index
    if (index instanceof IM.UnkeyedIndex) {
      return `${this.entity.name}, Addable`
    } else if (index instanceof IM.KeyedIndex) {
      if (index instanceof IM.MapIndex) {
        if (index.unique) {
          return `${this.entity.name}, Addable, Key, MapKey`
        } else {
          return `${this.entity.name}, Addable, Key, IndexKey, MapKey, ${this.defaultSubindexesClass}`
        }
      } else {
        if (index.unique) {
          return `${this.entity.name}, Addable, Key`
        } else {
          return `${this.entity.name}, Addable, Key, IndexKey, ${this.defaultSubindexesClass}`
        }
      }
    } else {
      throw new Error(`Unexpected case`)
    }
  }

  get indexConfigBaseClass() {
    const irt = this.IRTImport
    const className = `${irt}.indexes.${this.indexBaseClassName}Config`
    const params = this.indexConfigBaseClassParameters
    return `${className}<${params}>`
  }

  get indexConfigBaseClassParameters() {
    return this.indexBaseClassParameters
  }

  get indexBaseClassName() {
    const index = this.namedIndex.index
    if (index instanceof IM.HashSetIndex) {
      return "HashSetIndexImpl"
    } else if (index instanceof IM.ListSetIndex) {
      return "ListSetIndexImpl"
    } else if (index instanceof IM.HashMapIndex) {
      return index.unique ? "UniqueHashMapIndexImpl" : "ManyHashMapIndexImpl"
    } else if (index instanceof IM.SortedListIndex) {
      return index.unique
        ? "UniqueSortedListIndexImpl"
        : "ManySortedListIndexImpl"
    } else if (index instanceof IM.BTreeIndex) {
      return index.unique ? "UniqueBTreeIndexImpl" : "ManyBTreeIndexImpl"
    } else {
      throw new Error(`Unknown index class`)
    }
  }

  generateShouldIncludeFunction(index: IM.Index) {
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

  generateMapKey(index: IM.MapIndex) {
    const keyProperties = index.keyProperties
    if (keyProperties.length === 1) {
      const p = keyProperties[0]!
      this.p(`export type MapKey = ${this.keyPropertyType(p)}`)
      this.p()
      this.b(`function toMapKey(key: IndexKey): MapKey {`, `}`, () => {
        this.p(`return key`)
      })
      this.p()
      this.b(`function fromMapKey(mapKey: MapKey): IndexKey {`, `}`, () => {
        this.p(`return mapKey`)
      })
    } else {
      this.p(`export type MapKey = string`)
      this.p()
      this.b(`function toMapKey(key: IndexKey): MapKey {`, `}`, () => {
        this.b(`const keyVals = [`, `]`, () => {
          for (const p of keyProperties) {
            this.p(`key.${p.property.name},`)
          }
        })
        this.p(`return JSON.stringify(keyVals)`)
      })
      this.p()
      this.b(`function fromMapKey(mapKey: MapKey): IndexKey {`, `}`, () => {
        this.p(`const keyVals:Array<any> = JSON.parse(mapKey)`)
        this.b(`const key: IndexKey = {`, `}`, () => {
          let ix = 0
          for (const p of keyProperties) {
            this.p(`${p.property.name}: keyVals[${ix}],`)
            ix++
          }
        })
        this.p(`return key`)
      })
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
      for (const subindex of index.implSubindexes) {
        if (subindex.aliasToSibling == null) {
          if (subindex.index instanceof IM.KeyedIndex) {
            const subindexFile = Filenames.entityIndexImpl(
              this.entity,
              subindex
            )
            const subindexKeyName = this.importFrom(
              subindexFile,
              `Key`,
              `${subindex.name}Key`
            )
            this.p(`${subindex.name}: ${subindexKeyName}`)
          }
        }
      }
    })
    this.p()
    this.b(
      `function toSubindexKeys(entity: ${this.entityName}): SubindexKeys {`,
      `}`,
      () => {
        this.b(`return {`, `}`, () => {
          for (const subindex of index.implSubindexes) {
            if (subindex.aliasToSibling == null) {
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
    // FIXME - the IndexKey declaration is duplicated in
    // EntityIndexSourceFile - any way to share the same declaration?
    const keyProperties = index.keyProperties
    if (keyProperties.length === 1) {
      const p = keyProperties[0]!
      this.p(`export type IndexKey = ${this.keyPropertyType(p)}`)
      this.p()
      this.b(
        `export function toIndexKey(entity: ${this.entityName}): IndexKey {`,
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
        `export function toIndexKey(entity: ${this.entityName}): IndexKey {`,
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

  generateCompareKeys(index: IM.SortIndex) {
    const irt = this.IRTImport
    this.b(
      `compareKeys(key1: IndexKey, key2: IndexKey): ${irt}.indexes.sorting.SortKeyOrdering {`,
      `}`,
      () => {
        for (const property of index.properties) {
          const isOnlyProperty = index.properties.length === 1
          this.b(`{`, `}`, () => {
            this.p(
              `const result = ${this.generateCompareKeyProperty(
                property,
                isOnlyProperty
              )}`
            )
            this.b(
              `if (result !== ${irt}.indexes.sorting.SortKeyOrdering.KEY1_EQUALS_KEY2) {`,
              `}`,
              () => {
                this.p(`return result`)
              }
            )
          })
        }
        this.p(`return ${irt}.indexes.sorting.SortKeyOrdering.KEY1_EQUALS_KEY2`)
      }
    )
  }

  generateCompareKeyProperty(
    property: IM.SortIndexProperty,
    isOnlyProperty: boolean
  ) {
    const irt = this.IRTImport
    const key1 = isOnlyProperty ? `key1` : `key1.${property.property.name}`
    const key2 = isOnlyProperty ? `key2` : `key2.${property.property.name}`
    const compareArgs =
      property.sortDirection === "ascending"
        ? `${key1}, ${key2}`
        : `${key2}, ${key1}`
    let compareNulls = ``
    if (property.includeNull) {
      if (property.nullSortOrder === "nullFirst") {
        compareNulls = `NullFirst`
      } else {
        compareNulls = `NullLast`
      }
    }
    const compareFnc = this.getCompareFnc(property.property.type)

    return `${irt}.indexes.sorting.${compareFnc}${compareNulls}(${compareArgs})`
  }

  getCompareFnc(type: IM.Type) {
    if (type instanceof IM.PrimitiveType) {
      switch (type.typeName) {
        case "number":
          return "compareNumbers"
        case "boolean":
          return "compareBooleans"
        case "string":
          return "compareStrings"
        case "Date":
          return "compareDates"
        default:
          const unexpected: never = type.typeName
          throw new Error(`Unexpected type`)
      }
    } else {
      throw new Error(`type does not support comparison`)
    }
  }

  get defaultSubindexesClass() {
    const index = this.namedIndex.index
    if (!(index instanceof IM.KeyedIndex)) {
      throw new Error(`Assertion failed: index is not a KeyedIndex`)
    }
    const subindex = index.defaultSubindex
    const subindexFile = Filenames.entityIndexImpl(this.entity, subindex)
    const subindexClassName = this.importFrom(
      subindexFile,
      `${subindex.name}Impl`
    )
    return subindexClassName
  }

  // The "fixed keys" are the property values that every entity in
  // this index is expected to have (presumably because it's a
  // subindex of a MapIndex, so all entities in one subindex are
  // expected to correspond to a key in that MapIndex)
  generateFixedKeys(index: IM.SubIndex) {
    const parent = index.parentIndex
    const extendsDecl = (() => {
      if (parent instanceof IM.SubIndex) {
        const parentFile = Filenames.entityIndexImpl(this.entity, parent)
        const parentFixedKeysName = this.importFrom(parentFile, `FixedKeys`)
        return `extends ${parentFixedKeysName} `
      } else {
        return ""
      }
    })()
    this.b(`export interface FixedKeys ${extendsDecl}{`, `}`, () => {
      if (parent.index instanceof IM.KeyedIndex) {
        for (const keyProp of parent.index.keyProperties) {
          const keyPropType = this.keyPropertyType(keyProp)
          this.p(`${keyProp.property.name}: ${keyPropType}`)
        }
      }
    })
  }

  generateIndexValueFixedKeys() {
    const ix = this.namedIndex.index
    if (ix instanceof IM.KeyedIndex) {
      const extendsDecl = (() => {
        if (this.namedIndex instanceof IM.SubIndex) {
          const parent1 = this.namedIndex.parentIndex
          const parent = parent1.aliasToSibling ?? parent1
          const parentFile = Filenames.entityIndexImpl(this.entity, parent)
          const parentFixedKeysName = this.importFrom(
            parentFile,
            `IndexValueFixedKeys`
          )
          return `extends ${parentFixedKeysName} `
        } else {
          return ""
        }
      })()

      this.b(
        `export interface IndexValueFixedKeys ${extendsDecl}{`,
        `}`,
        () => {
          for (const keyProp of ix.keyProperties) {
            const keyPropType = this.keyPropertyType(keyProp)
            this.p(`${keyProp.property.name}: ${keyPropType}`)
          }
        }
      )
    }
  }

  generateIndexValueClass() {
    const ix = this.namedIndex.index
    if (ix instanceof IM.KeyedIndex) {
      const iface = this.importFrom(
        Filenames.entityIndex(this.entity, this.namedIndex),
        `IndexValue`
      )
      const addable = this.importFrom(
        Filenames.entityIndex(this.entity, this.namedIndex),
        `IndexValueAddable`
      )
      this.b(`export class IndexValueImpl implements ${iface} {`, `}`, () => {
        for (const subindex of ix.implSubindexes) {
          if (subindex.aliasToSibling == null) {
            const subindexFile = Filenames.entityIndexImpl(
              this.entity,
              subindex
            )
            const subindexClassName = this.importFrom(
              subindexFile,
              `${subindex.name}Impl`
            )
            this.p(`__${subindex.name}: ${subindexClassName}`)
          }
        }

        this.p()
        const irt = this.IRTImport
        this.b(
          `constructor(public model: ${this.modelName}, public context: ${irt}.indexes.IndexImplContext, public fixedKeys: IndexValueFixedKeys) {`,
          `}`,
          () => {
            for (const subindex of ix.implSubindexes) {
              if (subindex.aliasToSibling == null) {
                const subindexFile = Filenames.entityIndexImpl(
                  this.entity,
                  subindex
                )
                const createIndexName = this.importFrom(
                  subindexFile,
                  `create${subindex.name}Impl`
                )
                this.p(
                  `this.__${subindex.name} = ${createIndexName}(model, context, fixedKeys)`
                )
              }
            }
          }
        )

        for (const subindex of ix.implSubindexes) {
          this.p()
          this.b(`get ${subindex.name}() {`, `}`, () => {
            if (subindex.aliasToSibling == null) {
              this.p(`return this.__${subindex.name}`)
            } else {
              this.p(`return this.__${subindex.aliasToSibling.name}`)
            }
          })
        }

        // Implement IndexImpl
        this.p()
        this.p(
          `// The subindex that acts as the implementation of the IndexValue's IndexBase methods.  This can be any subindex that doesn't have any filters.`
        )
        this.b(`get allSubindex() {`, `}`, () => {
          this.p(`return this.__${ix.allSubindex!.name}`)
        })
        this.p()
        this.p(`// IndexBase methods`)
        this.b(`get count() {`, `}`, () => {
          this.p(`return this.allSubindex.count`)
        })
        this.p()
        this.b(`get entities() {`, `}`, () => {
          this.p(`return this.allSubindex.entities`)
        })
        this.p()
        this.b(`get entitiesArray() {`, `}`, () => {
          this.p(`return this.allSubindex.entitiesArray`)
        })
        this.p()
        this.b(`add(addable: ${addable}) {`, `}`, () => {
          this.p(`return this.allSubindex.add(addable)`)
        })
        this.p()
        this.b(`[Symbol.iterator]() {`, `}`, () => {
          this.p(`return this.allSubindex[Symbol.iterator]()`)
        })
      })
    }
  }
}
