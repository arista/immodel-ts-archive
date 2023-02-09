import * as TS from "./TSModel"
import * as HM from "./HModel"
import {CodeFiles, Codegen} from "minicodegen"

export class TSCodegen {
  files = new CodeFiles()

  constructor(public src: TS.Model, public outDir: string) {}

  static generateCode(src: TS.Model, outDir: string) {
    return new TSCodegen(src, outDir).run()
  }

  run() {
    this.generateSourceFiles()
    this.writeFiles()
  }

  writeFiles() {
    this.files.write({
      rootPath: this.outDir,
      log: true,
      dryRun: false,
    })
  }

  generateSourceFiles() {
    for (const sourceFile of this.src.sourceFiles) {
      this.generateSourceFile(sourceFile)
    }
  }

  generateSourceFile(sourceFile: TS.SourceFile) {
    const cg = Codegen()
    cg.addToCodeFiles(this.files, sourceFile.file)

    this.generateImports(sourceFile.imports, cg)

    if (sourceFile instanceof TS.EntitySourceFile) {
      this.generateEntitySourceFile(sourceFile, cg)
    } else if (sourceFile instanceof TS.DomainIndexSourceFile) {
      this.generateDomainIndexSourceFile(sourceFile, cg)
    }
  }

  generateImports(imports: TS.SourceFileImports, cg: Codegen) {
    let hadImports = false
    const sortedSources = [...imports.importSources].sort()
    for (const source of sortedSources) {
      const importedNames = source.nonStarImports.map((i) => i.importedName)
      const sortedImportNames = [...importedNames].sort()
      if (sortedImportNames.length > 1) {
        cg.println(`import {`)
        cg.indent(() => {
          for (let j = 0; j < sortedImportNames.length; j++) {
            const importedName = sortedImportNames[j]
            const i = source.importByImportedName.get(importedName)
            if (i != null) {
              if (i.importedName === i.exportedName) {
                cg.print(`${i.importedName}`)
              } else {
                cg.print(`${i.exportedName} as ${i.importedName}`)
              }
              if (j < sortedImportNames.length - 1) {
                cg.println(`,`)
              } else {
                cg.println(``)
              }
            }
          }
        })
        cg.println(`} from "${source.source}"`)
        hadImports = true
      } else if (sortedImportNames.length == 1) {
        const importedName = sortedImportNames[0]
        const i = source.importByImportedName.get(importedName)
        if (i != null) {
          if (i.importedName === i.exportedName) {
            cg.println(`import {${i.importedName}} from "${i.source}"`)
          } else {
            cg.println(
              `import {${i.exportedName} as ${i.importedName}} from "${i.source}"`
            )
          }
        }
        hadImports = true
      }

      const starImportedNames = source.starImports.map((i) => i.importedName)
      const sortedStarImportNames = [...starImportedNames].sort()
      for (const importedName of sortedStarImportNames) {
        const i = source.importByImportedName.get(importedName)
        if (i != null) {
          cg.println(`import * as ${i.importedName} from "${i.source}"`)
          hadImports = true
        }
      }
    }
    if (hadImports) {
      cg.println(``)
    }
  }

  generateEntitySourceFile(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    this.generateEntityClass(sourceFile, cg)
    cg.println(``)
    this.generateEntityCreateProps(sourceFile, cg)
    cg.println(``)
    this.generateEntityIndexes(sourceFile, cg)
  }

  generateEntityClass(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    cg.print(`export class ${sourceFile.entityClassName}`)
    if (sourceFile.entityClassExtends != null) {
      cg.print(` extends ${sourceFile.entityClassExtends}`)
    }
    cg.println(` {`)
    cg.indent(() => {
      this.generateEntityClassProperties(sourceFile, cg)
      cg.println(``)
      this.generateEntityClassConstructor(sourceFile, cg)
      this.generateEntityPropertyGettersAndSetters(sourceFile, cg)
    })
    cg.println(`}`)
  }

  generateEntityClassProperties(entity: TS.EntitySourceFile, cg: Codegen) {
    for (const property of entity.properties) {
      this.generateEntityClassProperty(entity, property, cg)
    }
  }

  generateEntityClassProperty(
    sourceFile: TS.EntitySourceFile,
    property: TS.EntityProperty,
    cg: Codegen
  ) {
    cg.print(`${property.memberVariableName}: `)
    const nullable =
      property.requirement === "nullable" ||
      property.requirement == "nonNullAssertion"
    this.generateType(sourceFile, property.type, cg, nullable)
    cg.println(``)
  }

  generateEntityCreateProps(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    cg.print(`export interface ${sourceFile.createPropsName}`)
    if (sourceFile.entityClassExtends != null) {
      cg.print(` extends ${sourceFile.createPropsExtends}`)
    }
    cg.println(` {`)
    cg.indent(() => {
      this.generateEntityCreatePropsProperties(sourceFile, cg)
    })
    cg.println(`}`)
  }

  generateEntityCreatePropsProperties(
    entity: TS.EntitySourceFile,
    cg: Codegen
  ) {
    for (const property of entity.properties) {
      this.generateEntityCreatePropsProperty(entity, property, cg)
    }
  }

  generateEntityCreatePropsProperty(
    sourceFile: TS.EntitySourceFile,
    property: TS.EntityProperty,
    cg: Codegen
  ) {
    cg.print(`${property.name}`)
    if (
      property.requirement === "nullable" ||
      property.requirement == "nonNullAssertion"
    ) {
      cg.print(`?`)
    }
    cg.print(`: `)
    this.generateType(sourceFile, property.type, cg)
    if (
      property.requirement === "nullable" ||
      property.requirement == "nonNullAssertion"
    ) {
      cg.print(` | null | undefined`)
    }
    cg.println(``)
  }

  generateEntityClassConstructor(entity: TS.EntitySourceFile, cg: Codegen) {
    cg.println(`constructor(props: ${entity.createPropsName}) {`)
    cg.indent(() => {
      if (entity.entityClassExtends != null) {
        cg.println(`super(props)`)
      }
      for (const property of entity.properties) {
        this.generateEntityClassConstructorProperty(entity, property, cg)
      }
    })
    cg.println(`}`)
  }

  generateEntityClassConstructorProperty(
    sourceFile: TS.EntitySourceFile,
    property: TS.EntityProperty,
    cg: Codegen
  ) {
    if (
      property.requirement === "nullable" ||
      property.requirement == "nonNullAssertion"
    ) {
      cg.println(
        `this.${property.memberVariableName} = (props.${property.name} == null) ? null : props.${property.name}`
      )
    } else if (property.requirement === "nonNull") {
      cg.println(`this.${property.memberVariableName} = props.${property.name}`)
    }
  }

  generateType(
    sourceFile: TS.EntitySourceFile,
    type: HM.Type,
    cg: Codegen,
    nullable: boolean = false
  ) {
    if (type instanceof HM.PrimitiveType) {
      cg.print(type.typeName)
    } else if (type instanceof HM.ImportedType) {
      throw new Error(`ImportedType not supported`)
    }
    if (nullable) {
      cg.print(` | null`)
    }
  }

  generateEntityPropertyGettersAndSetters(
    entity: TS.EntitySourceFile,
    cg: Codegen
  ) {
    for (const property of entity.properties) {
      cg.println(``)
      this.generateEntityPropertyGetter(entity, property, cg)
      cg.println(``)
      this.generateEntityPropertySetter(entity, property, cg)
    }
  }

  generateEntityPropertyGetter(
    sourceFile: TS.EntitySourceFile,
    property: TS.EntityProperty,
    cg: Codegen
  ) {
    cg.print(`get ${property.name}():`)
    this.generateType(sourceFile, property.type, cg)
    if (property.requirement === "nullable") {
      cg.print(` | null`)
    }
    cg.println(` {`)
    cg.indent(() => {
      if (property.requirement === "nonNullAssertion") {
        cg.println(`const ret = this.${property.memberVariableName}`)
        cg.println(`if (ret == null) {`)
        cg.println(`  throw new Error("Unexpected null value")`)
        cg.println(`}`)
        cg.println(`return ret`)
      } else {
        cg.println(`return this.${property.memberVariableName}`)
      }
    })
    cg.println(`}`)
  }

  generateEntityPropertySetter(
    sourceFile: TS.EntitySourceFile,
    property: TS.EntityProperty,
    cg: Codegen
  ) {
    cg.print(`set ${property.name}(value: `)
    this.generateType(sourceFile, property.type, cg)
    if (property.requirement === "nullable") {
      cg.print(` | null`)
    }
    cg.println(`) {`)
    cg.indent(() => {
      cg.println(`if (value !== this.${property.memberVariableName}) {`)
      cg.println(`  this.${property.memberVariableName} = value`)
      cg.println(`}`)
    })
    cg.println(`}`)
  }

  generateDomainIndexSourceFile(
    sourceFile: TS.DomainIndexSourceFile,
    cg: Codegen
  ) {
    for (const e of sourceFile.entityExports) {
      cg.println(`export * from "${e.source}"`)
    }
    if (
      sourceFile.entityExports.length > 0 &&
      sourceFile.domainExports.length > 0
    ) {
      cg.println(``)
    }
    for (const e of sourceFile.domainExports) {
      cg.println(`export * as ${e.name} from "${e.source}"`)
    }
  }

  generateEntityIndexes(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    for (const index of sourceFile.indexes) {
      cg.println(``)
      this.generateEntityIndex(sourceFile, index, cg)
    }
  }

  generateEntityIndex(
    sourceFile: TS.EntitySourceFile,
    index: TS.EntityIndex,
    cg: Codegen
  ) {
    cg.println(``)
    cg.println(`//--------------------------------------------------`)
    cg.println(`// Index ${index.baseName}`)
    switch (index.type) {
      case "EntityUniqueMappedIndex":
        this.generateEntityUniqueMappedIndex(sourceFile, index, cg)
        break
      case "EntityManyMappedIndex":
        this.generateEntityManyMappedIndex(sourceFile, index, cg)
        break
      case "EntitySortedIndex":
        this.generateEntitySortedIndex(sourceFile, index, cg)
        break
    }
  }

  generateEntityUniqueMappedIndex(
    sourceFile: TS.EntitySourceFile,
    index: TS.EntityUniqueMappedIndex,
    cg: Codegen
  ) {
    const baseName = index.baseName
    const kName = `${baseName}K`
    const ikName = `${baseName}IK`
    const eName = sourceFile.entityClassName
    const irt = index.runtimeImport

    cg.print(`export type ${kName} = `)
    this.generateType(sourceFile, index.kType, cg, index.kNullable)
    cg.println("")

    cg.print(`export type ${ikName} = `)
    this.generateType(sourceFile, index.ikType, cg, index.ikNullable)
    cg.println("")

    cg.print(`const ${baseName}IsIndexable = (k: ${kName}) => `)
    if (index.kNullable && !index.ikNullable) {
      cg.println(`k != null`)
    } else {
      cg.println(`true`)
    }

    cg.print(`const ${baseName}ToIndexableKey = (k: ${kName}):${ikName} => `)
    if (index.kNullable && !index.ikNullable) {
      cg.println(`${irt}.notNull(k)`)
    } else {
      cg.println(`k`)
    }

    cg.println(
      `const ${baseName}KeysEqual = (k1: ${ikName}, k2: ${ikName}) => k1 === k2`
    )

    cg.println(
      `const ${baseName}ToKey = (e: ${eName}): ${kName} => e.${index.propertyName}`
    )
    cg.println(
      `type ${baseName}Config = ${irt}.UniqueHashIndexConfig<${kName}, ${ikName}, ${eName}>`
    )
    cg.println(`type ${baseName} =`)
    cg.indent(() => {
      cg.println(`${irt}.Mapped<${ikName}, ${eName}, ${eName}>`)
      cg.println(`& ${irt}.ItemSetMutations<${eName}>`)
      // FIXME - add SortedKeys<IK, E> if the keys are sorted
    })
    cg.println(`type Mutable${baseName} =`)
    cg.indent(() => {
      cg.println(`${baseName}`)
      cg.println(`& ${irt}.IndexMutations<${eName}, ${kName}>`)
    })
    cg.println(`function create${baseName}():Mutable${baseName} {`)
    cg.indent(() => {
      cg.println(`const config:${baseName}Config = {`)
      cg.indent(() => {
        // FIXME - add name?
        cg.println(`isIndexable: ${baseName}IsIndexable,`)
        cg.println(`toIndexableKey: ${baseName}ToIndexableKey,`)
        cg.println(`keysEqual: ${baseName}KeysEqual,`)
        cg.println(`toKey: ${baseName}ToKey,`)
      })
      cg.println(`}`)
      cg.println(`return ${irt}.createUniqueHashIndex(config)`)
    })
    cg.println(`}`)
  }

  generateEntityManyMappedIndex(
    sourceFile: TS.EntitySourceFile,
    index: TS.EntityManyMappedIndex,
    cg: Codegen
  ) {
    const baseName = index.baseName
    const kName = `${baseName}K`
    const ikName = `${baseName}IK`
    const k2Name = `${baseName}K2`
    const i2Name = `${baseName}Value`
    const eName = sourceFile.entityClassName
    const irt = index.runtimeImport

    cg.println("")
    cg.println(`export interface ${kName} {`)
    cg.indent(() => {
      cg.print(`key: `)
      this.generateType(sourceFile, index.kType, cg, index.kNullable)
      cg.println("")
      cg.println(`nextKey: ${k2Name}`)
    })
    cg.println(`}`)

    cg.println("")
    cg.println(`export interface ${k2Name} {`)
    cg.indent(() => {
      for (const secondaryIndex of index.secondaryIndexes) {
        cg.println(`${secondaryIndex.name}: ${secondaryIndex.index.baseName}K`)
      }
    })
    cg.println(`}`)

    cg.println("")
    cg.print(`export type ${ikName} = `)
    this.generateType(sourceFile, index.ikType, cg, index.ikNullable)
    cg.println(``)
    cg.println(`const ${baseName}IsIndexable = (k: ${kName}) => {`)
    cg.indent(() => {
      // the key must be indexable
      if (index.kNullable && !index.ikNullable) {
        cg.println(`if (k.key == null) {`)
        cg.indent(() => {
          cg.println(`return false`)
        })
        cg.println(`}`)
      }

      if (index.secondaryIndexes.length == 0) {
        cg.println(`return true`)
      } else {
        // at least one of the secondary indexes must be indexable
        for (const secondaryIndex of index.secondaryIndexes) {
          cg.println(
            `if (${secondaryIndex.index.baseName}IsIndexable(k.nextKey.${secondaryIndex.name})) {`
          )
          cg.indent(() => {
            cg.println(`return true`)
          })
          cg.println(`}`)
        }
        cg.println(`return false`)
      }
    })
    cg.println(`}`)

    cg.println("")
    cg.print(`const ${baseName}ToIndexableKey = (k: ${kName}):${ikName} => `)
    if (index.kNullable && !index.ikNullable) {
      cg.println(`${irt}.notNull(k.key)`)
    } else {
      cg.println(`k.key`)
    }

    cg.println("")
    cg.println(
      `const ${baseName}KeysEqual = (k1: ${ikName}, k2: ${ikName}) => k1 === k2`
    )

    cg.println("")
    cg.println(`const ${baseName}ToKey = (e: ${eName}): ${kName} => {`)
    cg.indent(() => {
      cg.println(`return {`)
      cg.indent(() => {
        cg.println(`key: e.${index.propertyName},`)
        cg.println(`nextKey: {`)
        cg.indent(() => {
          for (const secondaryIndex of index.secondaryIndexes) {
            cg.println(
              `${secondaryIndex.name}: ${secondaryIndex.index.baseName}ToKey(e),`
            )
          }
        })
        cg.println(`}`)
      })
      cg.println(`}`)
    })
    cg.println(`}`)

    cg.println("")
    cg.println(`const ${baseName}GetNextKey = (key: ${kName}) => key.nextKey`)
    cg.println(``)
    cg.println(
      `const ${baseName}CreateSecondaryIndex = (key: ${ikName}) => new ${i2Name}(key)`
    )
    cg.println(``)

    cg.println("")
    cg.println(
      `export class ${i2Name} implements ${irt}.ItemSet<${eName}>, ${irt}.IndexMutations<${eName}, ${k2Name}> {`
    )
    cg.indent(() => {
      for (const secondaryIndex of index.secondaryIndexes) {
        cg.println(
          `${secondaryIndex.name}: Mutable${secondaryIndex.index.baseName}`
        )
      }
      cg.println(``)
      cg.println(`constructor(public key: ${ikName}) {`)
      cg.indent(() => {
        for (const secondaryIndex of index.secondaryIndexes) {
          cg.println(
            `this.${secondaryIndex.name} = create${secondaryIndex.index.baseName}()`
          )
        }
      })
      cg.println(`}`)
      cg.println(``)
      cg.println(`get count(): ${irt}.Integer {`)
      cg.indent(() => {
        cg.println(`let ret = 0`)
        for (const secondaryIndex of index.secondaryIndexes) {
          cg.println(`{`)
          cg.indent(() => {
            cg.println(`const count = this.${secondaryIndex.name}.count`)
            cg.println(`if (count > ret) {`)
            cg.indent(() => {
              cg.println(`ret = count`)
            })
            cg.println(`}`)
          })
          cg.println(`}`)
        }
        cg.println(`return ret`)
      })
      cg.println(`}`)
      cg.println(``)
      cg.println(`get isEmpty(): boolean {`)
      cg.indent(() => {
        for (const secondaryIndex of index.secondaryIndexes) {
          cg.println(`if (this.${secondaryIndex.name}.isEmpty) {`)
          cg.indent(() => {
            cg.println(`return false`)
          })
          cg.println(`}`)
        }
        cg.println(`return true`)
      })
      cg.println(`}`)
      cg.println(``)
      cg.println(`has(e: ${eName}): boolean {`)
      cg.indent(() => {
        for (const secondaryIndex of index.secondaryIndexes) {
          cg.println(`if (this.${secondaryIndex.name}.has(e)) {`)
          cg.indent(() => {
            cg.println(`return true`)
          })
          cg.println(`}`)
        }
        cg.println(`return false`)
      })
      cg.println(`}`)
      cg.println(``)
      cg.println(`addWithKey(e: ${eName}, key: ${k2Name}): number {`)
      cg.indent(() => {
        cg.println(`let ret = 0`)
        for (const secondaryIndex of index.secondaryIndexes) {
          cg.println(`{`)
          cg.indent(() => {
            cg.println(
              `const result = this.${secondaryIndex.name}.addWithKey(e, key.${secondaryIndex.name})`
            )
            cg.println(`if (result != 0) {`)
            cg.indent(() => {
              cg.println(`ret = result`)
            })
            cg.println(`}`)
          })
          cg.println(`}`)
        }
        cg.println(`return ret`)
      })
      cg.println(`}`)
      cg.println(``)
      cg.println(`removeWithKey(e: ${eName}, key: ${k2Name}): number {`)
      cg.indent(() => {
        cg.println(`let ret = 0`)
        for (const secondaryIndex of index.secondaryIndexes) {
          cg.println(`{`)
          cg.indent(() => {
            cg.println(
              `const result = this.${secondaryIndex.name}.removeWithKey(e, key.${secondaryIndex.name})`
            )
            cg.println(`if (result != 0) {`)
            cg.indent(() => {
              cg.println(`ret = result`)
            })
            cg.println(`}`)
          })
          cg.println(`}`)
        }
        cg.println(`return ret`)
      })
      cg.println(`}`)
      cg.println(``)
      cg.println(
        `keyChanged(e: ${eName}, oldKey: ${k2Name}, newKey: ${k2Name}): number {`
      )
      cg.indent(() => {
        cg.println(`let ret = 0`)
        for (const secondaryIndex of index.secondaryIndexes) {
          cg.println(`{`)
          cg.indent(() => {
            cg.println(
              `const result = this.${secondaryIndex.name}.keyChanged(e, oldKey.${secondaryIndex.name}, newKey.${secondaryIndex.name})`
            )
            cg.println(`if (result != 0) {`)
            cg.indent(() => {
              cg.println(`ret = result`)
            })
            cg.println(`}`)
          })
          cg.println(`}`)
        }
        cg.println(`return ret`)
      })
      cg.println(`}`)
      cg.println(``)
      cg.println(`[Symbol.iterator](): Iterator<${eName}> {`)
      cg.indent(() => {
        const secondaryIndex = index.secondaryIndexes[0]
        cg.println(`return this.${secondaryIndex.name}[Symbol.iterator]()`)
      })
      cg.println(`}`)
    })
    cg.println(`}`)
    cg.println(``)
    cg.println(
      `type ${baseName}Config = ${irt}.ManyHashIndexConfig<${eName}, ${kName}, ${ikName}, ${k2Name}, ${i2Name}>`
    )
    cg.println(``)
    cg.println(`type ${baseName} =`)
    cg.indent(() => {
      cg.println(`${irt}.Mapped<${ikName}, ${i2Name}, ${eName}>`)
      cg.println(`& ${irt}.ItemSetMutations<${eName}>`)
    })
    cg.println(``)
    cg.println(`type Mutable${baseName} =`)
    cg.indent(() => {
      cg.println(`${baseName}`)
      cg.println(`& ${irt}.IndexMutations<${eName}, ${kName}>`)
    })
    cg.println(``)
    cg.println(`function create${baseName}():Mutable${baseName} {`)
    cg.indent(() => {
      cg.println(`const config:${baseName}Config = {`)
      cg.indent(() => {
        // FIXME - add name?
        cg.println(`isIndexable: ${baseName}IsIndexable,`)
        cg.println(`toIndexableKey: ${baseName}ToIndexableKey,`)
        cg.println(`keysEqual: ${baseName}KeysEqual,`)
        cg.println(`toKey: ${baseName}ToKey,`)
        cg.println(`createSecondaryIndex: ${baseName}CreateSecondaryIndex,`)
        cg.println(`getNextKey: ${baseName}GetNextKey,`)
      })
      cg.println(`}`)
      cg.println(`return ${irt}.createManyHashIndex(config)`)
    })
    cg.println(`}`)

    // Recursively generate the secondary indexes
    for (const secondaryIndex of index.secondaryIndexes) {
      this.generateEntityIndex(sourceFile, secondaryIndex.index, cg)
    }
  }

  generateEntitySortedIndex(
    sourceFile: TS.EntitySourceFile,
    index: TS.EntitySortedIndex,
    cg: Codegen
  ) {
    const baseName = index.baseName
    const kName = `${baseName}K`
    const ikName = `${baseName}IK`
    const eName = sourceFile.entityClassName
    const irt = index.runtimeImport

    cg.println(`export interface ${kName} {`)
    cg.indent(() => {
      for (const p of index.properties) {
        cg.print(`${p.propertyName}: `)
        this.generateType(sourceFile, p.kType, cg, p.kNullable)
        cg.println(``)
      }
    })
    cg.println(`}`)

    cg.println(`export interface ${ikName} {`)
    cg.indent(() => {
      for (const p of index.properties) {
        cg.print(`${p.propertyName}: `)
        this.generateType(sourceFile, p.ikType, cg, p.ikNullable)
        cg.println(``)
      }
    })
    cg.println(`}`)

    cg.println(`const ${baseName}IsIndexable = (k: ${kName}) => {`)
    cg.indent(() => {
      for (const p of index.properties) {
        if (p.kNullable && !p.ikNullable) {
          cg.println(`if (k.${p.propertyName} == null) {`)
          cg.indent(() => {
            cg.println(`return false`)
          })
          cg.println(`}`)
        }
      }
      cg.println(`return true`)
    })
    cg.println(`}`)

    cg.println(`const ${baseName}ToIndexableKey = (k: ${kName}):${ikName} => {`)
    cg.indent(() => {
      cg.println(`return {`)
      cg.indent(() => {
        for (const p of index.properties) {
          cg.print(`${p.propertyName}: `)
          if (p.kNullable && !p.ikNullable) {
            cg.println(`${irt}.notNull(k.${p.propertyName}),`)
          } else {
            cg.println(`k.${p.propertyName},`)
          }
        }
      })
      cg.println(`}`)
    })
    cg.println(`}`)

    cg.println(
      `const ${baseName}KeysEqual = (k1: ${ikName}, k2: ${ikName}): boolean => {`
    )
    cg.indent(() => {
      for (const p of index.properties) {
        cg.println(`if (k1.${p.propertyName} !== k2.${p.propertyName}) {`)
        cg.indent(() => {
          cg.println("return false")
        })
        cg.println(`}`)
      }
      cg.println(`return true`)
    })
    cg.println(`}`)

    cg.println(`const ${baseName}ToKey = (e: ${eName}): ${kName} => {`)
    cg.indent(() => {
      cg.println(`return {`)
      cg.indent(() => {
        for (const p of index.properties) {
          cg.println(`${p.propertyName}: e.${p.propertyName},`)
        }
      })
      cg.println(`}`)
    })
    cg.println(`}`)

    cg.println(
      `const ${baseName}Compare = (k1: ${ikName}, k2: ${ikName}): ${irt}.SortKeyOrdering => {`
    )
    cg.indent(() => {
      for (const p of index.properties) {
        cg.println(`{`)
        cg.indent(() => {
          cg.print(`const cmp = ${irt}.${p.compareFnc}`)
          if (p.direction === "desc") {
            cg.println(`(k2.${p.propertyName}, k1.${p.propertyName})`)
          } else {
            cg.println(`(k1.${p.propertyName}, k2.${p.propertyName})`)
          }
          cg.println(`if (cmp != ${irt}.SortKeyOrdering.KEY1_EQUALS_KEY2) {`)
          cg.println(`  return cmp`)
          cg.println(`}`)
        })
        cg.println(`}`)
      }
      cg.println(`return ${irt}.SortKeyOrdering.KEY1_EQUALS_KEY2`)
    })
    cg.println(`}`)

    cg.println(
      `type ${baseName}Config = ${irt}.SortIndexConfig<${kName}, ${ikName}, ${eName}>`
    )
    cg.println(`type ${baseName} =`)
    cg.indent(() => {
      cg.println(`${irt}.Sorted<${ikName}, ${eName}>`)
      cg.println(`& ${irt}.ItemSetMutations<${eName}>`)
    })
    cg.println(`type Mutable${baseName} =`)
    cg.indent(() => {
      cg.println(`${baseName}`)
      cg.println(`& ${irt}.IndexMutations<${eName}, ${kName}>`)
    })
    cg.println(`function create${baseName}():Mutable${baseName} {`)
    cg.indent(() => {
      cg.println(`const config:${baseName}Config = {`)
      cg.indent(() => {
        // FIXME - add name?
        cg.println(`isIndexable: ${baseName}IsIndexable,`)
        cg.println(`toIndexableKey: ${baseName}ToIndexableKey,`)
        cg.println(`keysEqual: ${baseName}KeysEqual,`)
        cg.println(`toKey: ${baseName}ToKey,`)
        cg.println(`compare: ${baseName}Compare,`)
      })
      cg.println(`}`)
      cg.println(`return ${irt}.createSortIndex(config)`)
    })
    cg.println(`}`)
  }
}
