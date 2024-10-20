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
    } else if (sourceFile instanceof TS.ModelIndexSourceFile) {
      this.generateModelIndexSourceFile(sourceFile, cg)
    } else if (sourceFile instanceof TS.DomainEntitiesSourceFile) {
      this.generateDomainEntitiesSourceFile(sourceFile, cg)
    } else if (sourceFile instanceof TS.ModelSourceFile) {
      this.generateModelSourceFile(sourceFile, cg)
    }
  }

  generateImports(imports: TS.SourceFileImports, cg: Codegen) {
    let hadImports = false
    const sortedSources = [...imports.importSources].sort()
    for (const source of sortedSources) {
      const importedNames = source.nonStarImports.map((i) => i.importedName)
      const sortedImportNames = [...importedNames].sort()
      if (sortedImportNames.length > 1) {
        cg.block(`import {`, `} from "${source.source}"`, () => {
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
                cg.println()
              }
            }
          }
        })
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
      cg.println()
    }
  }

  generateEntitySourceFile(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    this.generateEntityClass(sourceFile, cg)
    cg.println()
    this.generateEntityCreateProps(sourceFile, cg)
    cg.println()
    this.generateEntitiesClass(sourceFile, cg)

    this.generateEntityIndexes(sourceFile, cg)
  }

  generateEntityClass(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    const irt = sourceFile.runtimeImport
    const modelImport = sourceFile.modelImport
    cg.print(`export class ${sourceFile.entityClassName}`)
    if (sourceFile.entityClassExtends != null) {
      cg.print(` extends ${sourceFile.entityClassExtends}`)
    } else {
      cg.print(` extends ${irt}.EntityBase<${modelImport}>`)
    }
    cg.block(` {`, `}`, () => {
      this.generateEntityClassProperties(sourceFile, cg)
      cg.println()
      this.generateEntityClassConstructor(sourceFile, cg)
      this.generateEntityPropertyGettersAndSetters(sourceFile, cg)
      this.generateEntityRelationships(sourceFile, cg)
      this.generateEntityInternalMethods(sourceFile, cg, irt)
    })
  }

  generateEntityClassProperties(entity: TS.EntitySourceFile, cg: Codegen) {
    for (const property of entity.declaredProperties) {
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
    cg.println()
  }

  generateEntityCreateProps(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    cg.print(`export interface ${sourceFile.createPropsName}`)
    if (sourceFile.entityClassExtends != null) {
      cg.print(` extends ${sourceFile.createPropsExtends}`)
    }
    cg.block(` {`, `}`, () => {
      this.generateEntityCreatePropsProperties(sourceFile, cg)
    })
  }

  generateEntityInternalMethods(sourceFile: TS.EntitySourceFile, cg: Codegen, irt: string) {
    cg.println()
    cg.block(
      `__cascadeDeletes(op: ${irt}.DeleteOperation) {`,
      `}`,
      () => {
        cg.println(`super.__cascadeDeletes(op)`)
        for(const r of sourceFile.declaredRelationships) {
          if (r instanceof TS.EntityDeclaredRelationship) {
            if (r.relationshipType === "has-many") {
              if (r.otherPropNullable) {
                cg.println(`// Cascade to has-many ${r.name} by setting the referring property to null`)
                cg.println(`this.__cascadeDeleteToHasMany(this.${r.name}, op, (e,op)=>e.${r.otherPropName} = null)`)
              }
              else {
                cg.println(`// Cascade to has-many ${r.name} by deleting since the referring property cannot be set to null`)
                cg.println(`this.__cascadeDeleteToHasMany(this.${r.name}, op, (e,op)=>e.__prepareDelete(op))`)
              }
            }
            else  if (r.relationshipType === "has-one") {
              if (r.otherPropNullable) {
                cg.println(`// Cascade to has-one ${r.name} by setting the referring property to null`)
                cg.println(`this.__cascadeDeleteToHasOne(this.${r.name}, op, (e,op)=>e.${r.otherPropName} = null)`)
              }
              else {
                cg.println(`// Cascade to has-one ${r.name} by deleting since the referring property cannot be set to null`)
                cg.println(`this.__cascadeDeleteToHasOne(this.${r.name}, op, (e,op)=>e.__prepareDelete(op))`)
              }
            }
          }
        }
      }
    )
    cg.println()
    cg.block(
      `__addToIndexes() {`,
      `}`,
      () => {
        cg.println(`super.__addToIndexes()`)
        cg.println(`this.__model.entities.${sourceFile.entityClassFullName}.__addToIndexes(this)`)
      }
    )
    cg.println()
    cg.block(
      `__removeFromIndexes() {`,
      `}`,
      () => {
        cg.println(`super.__removeFromIndexes()`)
        cg.println(`this.__model.entities.${sourceFile.entityClassFullName}.__removeFromIndexes(this)`)
      }
    )
  }

  generateEntitiesClass(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    const irt = sourceFile.runtimeImport
    const modelImport = sourceFile.modelImport
    cg.block(
      `export class ${sourceFile.entitiesClassName} extends ${irt}.EntitiesBase<${modelImport}> {`,
      `}`,
      () => {
        for (const index of sourceFile.indexes) {
          cg.println(`_${index.name}: Mutable${index.baseName} | null = null`)
        }
        cg.println()
        cg.block(`constructor(__model: ${modelImport}) {`, `}`, () => {
          cg.println(`super(__model)`)
        })
        cg.println()
        cg.block(
          `create(props: ${sourceFile.createPropsName}): ${sourceFile.entityClassName} {`,
          `}`,
          () => {
            cg.println(
              `const ret = new ${sourceFile.entityClassName}(this.__model, props)`
            )
            cg.println(`ret.__addToIndexes()`)
            cg.println(`return ret`)
          }
        )

        cg.println()
        cg.block(`__addToIndexes(e:${sourceFile.entityClassName}) {`, `}`, () => {
          // Note that this is only intended to add to this Entities'
          // indexes, not thesuperclasses.  The Entity is expected to
          // do that using its addToIndexes call in its inheritance
          // chain
          for (const index of sourceFile.indexes) {
            cg.block(`{`, `}`, () => {
              cg.println(`const key = ${index.baseName}ToKey(e)`)
              cg.println(`this.${index.name}.addWithKey(e, key)`)
            })
          }
        })

        cg.println()
        cg.block(
          `__removeFromIndexes(e:${sourceFile.entityClassName}) {`,
          `}`,
          () => {
            // Note that this is only intended to remove from this
            // Entities' indexes, not the superclasses.  The Entity is
            // expected to do that using its removeFromIndexes call in
            // its inheritance chain
            for (const index of sourceFile.indexes) {
              cg.block(`{`, `}`, () => {
                cg.println(`const key = ${index.baseName}ToKey(e)`)
                cg.println(`this.${index.name}.removeWithKey(e, key)`)
              })
            }
          }
        )

        for (const index of sourceFile.indexes) {
          cg.println()
          cg.block(
            `get ${index.name}(): Mutable${index.baseName} {`,
            `}`,
            () => {
              cg.block(`if (this._${index.name} == null) {`, `}`, () => {
                cg.println(`this._${index.name} = create${index.baseName}()`)
              })
              cg.println(`return this._${index.name}`)
            }
          )
        }
      }
    )
  }

  generateEntityCreatePropsProperties(
    entity: TS.EntitySourceFile,
    cg: Codegen
  ) {
    for (const property of entity.declaredProperties) {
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
    cg.println()
  }

  generateEntityClassConstructor(entity: TS.EntitySourceFile, cg: Codegen) {
    const modelImport = entity.modelImport
    cg.block(
      `constructor(__model: ${modelImport}, props: ${entity.createPropsName}) {`,
      `}`,
      () => {
        if (entity.entityClassExtends != null) {
          cg.println(`super(__model, props)`)
        } else {
          cg.println(`super(__model)`)
        }
        for (const property of entity.declaredProperties) {
          this.generateEntityClassConstructorProperty(entity, property, cg)
        }
      }
    )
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
    for (const property of entity.allProperties) {
      cg.println()
      this.generateEntityPropertyGetter(entity, property, cg)
      cg.println()
      this.generateEntityPropertySetter(entity, property, cg)
      cg.println()
      this.generateEntityPropertyDoSetter(entity, property, cg)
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
    cg.block(` {`, `}`, () => {
      if (property.isOverride) {
        cg.println(`return super.${property.name}`)
      } else {
        if (property.requirement === "nonNullAssertion") {
          cg.println(`const ret = this.${property.memberVariableName}`)
          cg.println(`if (ret == null) {`)
          cg.println(`  throw new Error("Unexpected null value")`)
          cg.println(`}`)
          cg.println(`return ret`)
        } else {
          cg.println(`return this.${property.memberVariableName}`)
        }
      }
    })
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
    cg.block(`) {`, `}`, () => {
      cg.block(
        `if (value !== this.${property.memberVariableName}) {`,
        `}`,
        () => {
          cg.println(`this.__set${property.name}(value)`)
        }
      )
    })
  }

  generateEntityPropertyDoSetter(
    sourceFile: TS.EntitySourceFile,
    property: TS.EntityProperty,
    cg: Codegen
  ) {
    cg.print(`__set${property.name}(value: `)
    this.generateType(sourceFile, property.type, cg)
    if (property.requirement === "nullable") {
      cg.print(` | null`)
    }
    cg.block(`) {`, `}`, () => {
      if (property.dependentIndexes.length > 0) {
        cg.println(
          `// Take a snapshot of the keys for the indexes that will be affected`
        )
      }
      for (let i = 0; i < property.dependentIndexes.length; i++) {
        const di = property.dependentIndexes[i]
        cg.println(`const oldKey${i} = this.__model.entities.${di.indexFullName}.toKey(this)`)
        
      }
      if (property.dependentIndexes.length > 0) {
        cg.println()
      }

      if (property.isOverride) {
        cg.println(
          `// This overrides an ancestor's property, so call the super so that it`
        )
        cg.println(`// has the opportunity to update its indexes`)
        cg.println(`super.__set${property.name}(value)`)
      } else {
        cg.println(`// Assign the new property value`)
        cg.println(`this.${property.memberVariableName} = value`)
      }

      if (property.dependentIndexes.length > 0) {
        cg.println()
        cg.println(`// Update the affected indexes`)
      }
      for (let i = 0; i < property.dependentIndexes.length; i++) {
        const di = property.dependentIndexes[i]
        cg.println(`const newKey${i} = this.__model.entities.${di.indexFullName}.toKey(this)`)
        cg.println(
          `this.__model.entities.${di.indexFullName}.keyChanged(this, oldKey${i}, newKey${i})`
        )
      }

      // FIXME - if not an ovveride, update the value supplier
    })
  }

  generateEntityRelationships(entity: TS.EntitySourceFile, cg: Codegen) {
    for (const relationship of entity.allRelationships) {
      cg.println()
      if (relationship instanceof TS.EntityInheritedRelationship) {
        this.generateEntityInheritedRelationship(entity, relationship, cg)
      } else if (relationship instanceof TS.EntityDeclaredRelationship) {
        this.generateEntityDeclaredRelationship(entity, relationship, cg)
      }
    }
  }

  generateEntityDeclaredRelationship(
    entity: TS.EntitySourceFile,
    relationship: TS.EntityDeclaredRelationship,
    cg: Codegen
  ) {
    cg.print(`get ${relationship.name}(): ${relationship.indexValueType}`)
    if (relationship.optional) {
      cg.print(` | null`)
    }
    cg.block(` {`, `}`, () => {
      const method = relationship.optional ? "tryGet" : "get"
      cg.println(
        `return this.__model.entities.${relationship.otherEntityFullName}.${relationship.otherIndexName}.${method}(this.${relationship.ourPropName})`
      )
    })

    // FIXME - implement the setter (for has-one or belongs-to)
  }

  generateEntityInheritedRelationship(
    entity: TS.EntitySourceFile,
    relationship: TS.EntityInheritedRelationship,
    cg: Codegen
  ) {
    // FIXME - implement this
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
      cg.println()
    }
    for (const e of sourceFile.domainExports) {
      cg.println(`export * as ${e.name} from "${e.source}"`)
    }
    cg.println()
    cg.println(`export * from "./DomainEntities"`)
  }

  generateEntityIndexes(sourceFile: TS.EntitySourceFile, cg: Codegen) {
    for (const index of sourceFile.indexes) {
      this.generateEntityIndex(sourceFile, index, null, cg)
    }
  }

  generateEntityIndex(
    sourceFile: TS.EntitySourceFile,
    index: TS.EntityIndex,
    parentIndex: TS.EntityManyMappedIndex | null,
    cg: Codegen
  ) {
    cg.println()
    cg.println(`//--------------------------------------------------`)
    cg.println(`// Index ${index.baseName}`)
    switch (index.type) {
      case "EntityUniqueMappedIndex":
        this.generateEntityUniqueMappedIndex(sourceFile, index, parentIndex, cg)
        break
      case "EntityManyMappedIndex":
        this.generateEntityManyMappedIndex(sourceFile, index, parentIndex, cg)
        break
      case "EntitySortedIndex":
        this.generateEntitySortedIndex(sourceFile, index, parentIndex, cg)
        break
    }
  }

  generateEntityUniqueMappedIndex(
    sourceFile: TS.EntitySourceFile,
    index: TS.EntityUniqueMappedIndex,
    parentIndex: TS.EntityManyMappedIndex | null,
    cg: Codegen
  ) {
    const baseName = index.baseName
    const kName = `${baseName}K`
    const ikName = `${baseName}IK`
    const eName = sourceFile.entityClassName
    const irt = index.runtimeImport

    cg.println()
    cg.println("// The key extracted from the entity")
    cg.print(`export type ${kName} = `)
    this.generateType(sourceFile, index.kType, cg, index.kNullable)
    cg.println()

    cg.println()
    cg.println("// The indexable key")
    cg.print(`export type ${ikName} = `)
    this.generateType(sourceFile, index.ikType, cg, index.ikNullable)
    cg.println()

    cg.println()
    cg.println(
      "// Returns true if the key can be turned into an indexable key and included in the index"
    )
    cg.print(`const ${baseName}IsIndexable = (k: ${kName}) => `)
    if (index.kNullable && !index.ikNullable) {
      cg.println(`k != null`)
    } else {
      cg.println(`true`)
    }

    cg.println()
    cg.println("// Extracts the key from the entity")
    cg.println(
      `export const ${baseName}ToKey = (e: ${eName}): ${kName} => e.${index.propertyName}`
    )

    cg.println()
    cg.println("// The configuration for the index")
    cg.print(
      `class ${baseName}Config implements ${irt}.UniqueHashIndexConfig<${kName}, ${ikName}, ${eName}>`
    )
    cg.block(` {`, `}`, () => {
      cg.print(`constructor(`)
      if (parentIndex != null) {
        cg.print(`public parentValue: ${parentIndex.baseName}ValueImpl`)
        cg.print(`, public key: ${parentIndex.baseName}IK`)
      }
      cg.print(`)`)
      cg.block(` {`, `}`, () => {})

      cg.println()
      cg.println(
        "// Returns true if the key can be turned into an indexable key and included in the index"
      )
      cg.block(`isIndexable(k: ${kName}): boolean {`, `}`, () => {
        cg.println(`return ${baseName}IsIndexable(k)`)
      })

      cg.println()
      cg.println("// Converts the key to an indexable key")
      cg.block(`toIndexableKey(k: ${kName}):${ikName} {`, `}`, () => {
        if (index.kNullable && !index.ikNullable) {
          cg.println(`return ${irt}.notNull(k)`)
        } else {
          cg.println(`return k`)
        }
      })

      cg.println()
      cg.println("// Returns true if two keys are equal")
      cg.block(
        `keysEqual(k1: ${ikName}, k2: ${ikName}): boolean {`,
        `}`,
        () => {
          cg.println(`return k1 === k2`)
        }
      )

      cg.println()
      cg.println("// Extracts the key from the entity")
      cg.block(`toKey(e: ${eName}): ${kName} {`, `}`, () => {
        cg.println(`return ${baseName}ToKey(e)`)
      })

      cg.println()
      cg.println("// Flag if the index's keys should be sorted")
      cg.block(`get sortKeys(): boolean {`, `}`, () => {
        cg.println(`return ${index.sortKeys !== "SortKeysNone"}`)
      })

      cg.println()
      cg.println("// The compare function for the index's sorted keys")
      cg.block(
        `compare(k1: ${ikName}, k2: ${ikName}): ${irt}.SortKeyOrdering {`,
        `}`,
        () => {
          switch (index.sortKeys) {
            case "SortKeysNone":
              cg.println(`throw new Error("Unexpected call for unsorted keys")`)
              break
            case "SortKeysAsc":
              cg.println(`return ${irt}.${index.sortKeysCompareFnc}(k1, k2)`)
              break
            case "SortKeysDesc":
              cg.println(`return ${irt}.${index.sortKeysCompareFnc}(k2, k1)`)
              break
          }
        }
      )

      if (parentIndex != null) {
        cg.println()
        cg.println(
          `// Modifies an item's properties so that it will be found in this index`
        )
        cg.block(`onAdd(e: ${eName}) {`, `}`, () => {
          cg.println(`this.parentValue.add(e)`)
        })
        cg.println()
        cg.println(
          `// Modifies an item's properties so that it will no longer be in this index`
        )
        cg.block(`onRemove(e: ${eName}) {`, `}`, () => {
          cg.println(`this.parentValue.remove(e)`)
        })
      }
    })

    cg.println()
    cg.println("// The index as presented to the application")
    cg.println(`type ${baseName} =`)
    cg.indent(() => {
      cg.println(`${irt}.Mapped<${ikName}, ${eName}, ${eName}>`)
      cg.println(`& ${irt}.ItemSetMutations<${eName}>`)
      if (index.sortKeysCompareFnc != null) {
        cg.println(`& ${irt}.SortedKeys<${ikName}, ${eName}>`)
      }
    })

    cg.println()
    cg.println("// The index as used internally")
    cg.println(`type Mutable${baseName} =`)
    cg.indent(() => {
      cg.println(`${baseName}`)
      cg.println(`& ${irt}.IndexMutations<${eName}, ${kName}>`)
    })

    cg.println()
    cg.println("// The index creation function")
    if (parentIndex != null) {
      cg.block(
        `function create${baseName}(parentValue: ${parentIndex.baseName}ValueImpl, key: ${parentIndex.baseName}IK):Mutable${baseName} {`,
        `}`,
        () => {
          cg.println(`const config = new ${baseName}Config(parentValue, key)`)
          cg.println(`return ${irt}.createUniqueHashIndex(config)`)
        }
      )
    } else {
      cg.block(`function create${baseName}():Mutable${baseName} {`, `}`, () => {
        cg.println(`const config = new ${baseName}Config()`)
        cg.println(`return ${irt}.createUniqueHashIndex(config)`)
      })
    }
  }

  generateEntityManyMappedIndex(
    sourceFile: TS.EntitySourceFile,
    index: TS.EntityManyMappedIndex,
    parentIndex: TS.EntityManyMappedIndex | null,
    cg: Codegen
  ) {
    const baseName = index.baseName
    const kName = `${baseName}K`
    const ikName = `${baseName}IK`
    const k2Name = `${baseName}K2`
    const i2Name = `${baseName}Value`
    const eName = sourceFile.entityClassName
    const irt = index.runtimeImport

    cg.println()
    cg.println("// The key extracted from the entity")
    cg.block(`export interface ${kName} {`, `}`, () => {
      cg.print(`key: `)
      this.generateType(sourceFile, index.kType, cg, index.kNullable)
      cg.println()
      cg.println(`nextKey: ${k2Name}`)
    })

    cg.println()
    cg.println("// The keys of the secondary indexes")
    cg.block(`export interface ${k2Name} {`, `}`, () => {
      for (const secondaryIndex of index.secondaryIndexes) {
        cg.println(`${secondaryIndex.name}: ${secondaryIndex.index.baseName}K`)
      }
    })

    cg.println()
    cg.println("// The indexable key")
    cg.print(`export type ${ikName} = `)
    this.generateType(sourceFile, index.ikType, cg, index.ikNullable)
    cg.println()
    cg.println(
      "// Returns true if the key can be turned into an indexable key and included in the index"
    )
    cg.block(`const ${baseName}IsIndexable = (k: ${kName}) => {`, `}`, () => {
      if (index.kNullable && !index.ikNullable) {
        cg.println(`// The key must be indexable`)
        cg.block(`if (k.key == null) {`, `}`, () => {
          cg.println(`return false`)
        })
      }

      if (index.secondaryIndexes.length == 0) {
        cg.println(`return true`)
      } else {
        cg.println(`// At least one secondary index must be indexable`)
        for (const secondaryIndex of index.secondaryIndexes) {
          cg.block(
            `if (${secondaryIndex.index.baseName}IsIndexable(k.nextKey.${secondaryIndex.name})) {`,
            `}`,
            () => {
              cg.println(`return true`)
            }
          )
        }
        cg.println(`return false`)
      }
    })

    cg.println()
    cg.println("// Extracts the key from the entity")
    cg.block(
      `export const ${baseName}ToKey = (e: ${eName}): ${kName} => {`,
      `}`,
      () => {
        cg.block(`return {`, `}`, () => {
          cg.println(`// The key from this index`)
          cg.println(`key: e.${index.propertyName},`)
          cg.println(`// The keys from the secondary indexes`)
          cg.println(`nextKey: ${baseName}ToNextKey(e)`)
        })
      }
    )
    cg.println()
    cg.println("// Extracts the combined keys from the secondary indexes")
    cg.block(
      `export const ${baseName}ToNextKey = (e: ${eName}): ${k2Name} => {`,
      `}`,
      () => {
        cg.block(`return {`, `}`, () => {
          for (const secondaryIndex of index.secondaryIndexes) {
            cg.println(
              `${secondaryIndex.name}: ${secondaryIndex.index.baseName}ToKey(e),`
            )
          }
        })
      }
    )

    cg.println()
    cg.println(
      `// The set of secondary indexes corresponding to each key in the index`
    )
    cg.block(`export interface ${baseName}SecondaryIndexes {`, `}`, () => {
      for (const secondaryIndex of index.secondaryIndexes) {
        cg.println(
          `${secondaryIndex.name}: Mutable${secondaryIndex.index.baseName}`
        )
      }
    })

    cg.println()
    cg.println(
      `// The value corresponding to a key in the index, as exposed to the application.`
    )
    cg.println(
      `// The set of secondary indexes is exposed as properties, allowing the`
    )
    cg.println(
      `// application to further examine the key's Entities through those indexes.`
    )
    cg.println(
      `// The value also implements ItemSet, allowing the application to perform`
    )
    cg.println(
      `// basic operations on all the Entities corresponding to the key,`
    )
    cg.println(
      `// including iteration, without having to consult a secondary index.`
    )
    cg.println(
      `export type ${i2Name} = ${baseName}SecondaryIndexes & ${irt}.ItemSet<${eName}> & ${irt}.ItemSetMutations<${eName}>`
    )

    cg.println()
    cg.println(`// Internal implementation of ${i2Name}`)
    cg.block(
      `class ${i2Name}Impl implements ${i2Name}, ${irt}.IndexMutations<${eName}, ${k2Name}>, ${irt}.ItemSetMutations<${eName}> {`,
      `}`,
      () => {
        for (const secondaryIndex of index.secondaryIndexes) {
          cg.println(
            `${secondaryIndex.name}: Mutable${secondaryIndex.index.baseName}`
          )
        }
        cg.println()
        cg.print(`constructor(`)
        if (parentIndex != null) {
          cg.print(`public parentValue: ${parentIndex.baseName}ValueImpl, `)
        }
        cg.print(`public key: ${ikName}`)
        cg.print(`)`)
        cg.block(` {`, `}`, () => {
          for (const secondaryIndex of index.secondaryIndexes) {
            cg.println(
              `this.${secondaryIndex.name} = create${secondaryIndex.index.baseName}(this, key)`
            )
          }
        })
        cg.println()
        cg.println(`// Returns the count of the largest secondary index`)
        cg.block(`get count(): ${irt}.Integer {`, `}`, () => {
          cg.println(`let ret = 0`)
          for (const secondaryIndex of index.secondaryIndexes) {
            cg.block(`{`, `}`, () => {
              cg.println(`const count = this.${secondaryIndex.name}.count`)
              cg.block(`if (count > ret) {`, `}`, () => {
                cg.println(`ret = count`)
              })
            })
          }
          cg.println(`return ret`)
        })
        cg.println()
        cg.println(`// Returns true if all the secondary indexes are empty`)
        cg.block(`get isEmpty(): boolean {`, `}`, () => {
          for (const secondaryIndex of index.secondaryIndexes) {
            cg.block(`if (!this.${secondaryIndex.name}.isEmpty) {`, `}`, () => {
              cg.println(`return false`)
            })
          }
          cg.println(`return true`)
        })
        cg.println()
        cg.println(`// Returns true if any secondary index contains the entity`)
        cg.block(`has(e: ${eName}): boolean {`, `}`, () => {
          for (const secondaryIndex of index.secondaryIndexes) {
            cg.block(`if (this.${secondaryIndex.name}.has(e)) {`, `}`, () => {
              cg.println(`return true`)
            })
          }
          cg.println(`return false`)
        })
        cg.println()
        cg.println(
          `// Returns an iterator over the first of the secondary indexes`
        )
        cg.block(`[Symbol.iterator](): Iterator<${eName}> {`, `}`, () => {
          const secondaryIndex = index.secondaryIndexes[0]
          cg.println(`return this.${secondaryIndex.name}[Symbol.iterator]()`)
        })
        cg.println()
        cg.println(
          `// Modifies an item's properties so that it will be found in this index`
        )
        cg.block(`add(e: ${eName}) {`, `}`, () => {
          cg.println(
            `// Set the property value that will cause the entity to appear in this index`
          )
          cg.println(`e.${index.propertyName} = this.key`)
          if (parentIndex != null) {
            cg.println(`// Have the "parent" mapped index do the same`)
            cg.println(`this.parentValue.add(e)`)
          }
        })
        cg.println()
        cg.println(
          `// Modifies an item's properties so that it will no longer be in this index.`
        )
        cg.println(
          `// If the item's properties cannot be so-modified (e.g., they aren't nullable)`
        )
        cg.println(
          `// then the item will be deleted`
        )
        cg.block(`remove(e: ${eName}) {`, `}`, () => {
          if (index.kNullable) {
            cg.println(`e.${index.propertyName} = null`)
          }
          else {
            cg.println(`e.deleteEntity()`)
          }
        })
        cg.println()
        cg.println(`//-------------------------------------`)
        cg.println(`// Internal methods used by the indexes`)
        cg.println()
        cg.block(
          `toKey(e: ${eName}): ${k2Name} {`,
          `}`,
          () => {
            cg.println(`return ${baseName}ToNextKey(e)`)
          })
        cg.println()
        cg.block(
          `addWithKey(e: ${eName}, key: ${k2Name}): number {`,
          `}`,
          () => {
            cg.println(`let ret = 0`)
            for (const secondaryIndex of index.secondaryIndexes) {
              cg.block(`{`, `}`, () => {
                cg.println(
                  `const result = this.${secondaryIndex.name}.addWithKey(e, key.${secondaryIndex.name})`
                )
                cg.block(`if (result != 0) {`, `}`, () => {
                  cg.println(`ret = result`)
                })
              })
            }
            cg.println(`return ret`)
          }
        )
        cg.println()
        cg.block(
          `removeWithKey(e: ${eName}, key: ${k2Name}): number {`,
          `}`,
          () => {
            cg.println(`let ret = 0`)
            for (const secondaryIndex of index.secondaryIndexes) {
              cg.block(`{`, `}`, () => {
                cg.println(
                  `const result = this.${secondaryIndex.name}.removeWithKey(e, key.${secondaryIndex.name})`
                )
                cg.block(`if (result != 0) {`, `}`, () => {
                  cg.println(`ret = result`)
                })
              })
            }
            cg.println(`return ret`)
          }
        )
        cg.println()
        cg.block(
          `keyChanged(e: ${eName}, oldKey: ${k2Name}, newKey: ${k2Name}): number {`,
          `}`,
          () => {
            cg.println(`let ret = 0`)
            for (const secondaryIndex of index.secondaryIndexes) {
              cg.block(`{`, `}`, () => {
                cg.println(
                  `const result = this.${secondaryIndex.name}.keyChanged(e, oldKey.${secondaryIndex.name}, newKey.${secondaryIndex.name})`
                )
                cg.block(`if (result != 0) {`, `}`, () => {
                  cg.println(`ret = result`)
                })
              })
            }
            cg.println(`return ret`)
          }
        )
      }
    )

    cg.println()
    cg.println("// The configuration for the index")
    cg.print(
      `class ${baseName}Config implements ${irt}.ManyHashIndexConfig<${eName}, ${kName}, ${ikName}, ${k2Name}, ${i2Name}Impl>`
    )
    cg.block(` {`, `}`, () => {
      cg.print(`constructor(`)
      if (parentIndex != null) {
        cg.print(`public parentValue: ${parentIndex.baseName}ValueImpl`)
        cg.print(`, public key: ${parentIndex.baseName}IK`)
      }
      cg.print(`)`)
      cg.block(` {`, `}`, () => {})

      cg.println()
      cg.println(
        "// Returns true if the key can be turned into an indexable key and included in the index"
      )
      cg.block(`isIndexable(k: ${kName}) {`, `}`, () => {
        cg.println(`return ${baseName}IsIndexable(k)`)
      })

      cg.println()
      cg.println("// Converts the key to the indexable key for this index")
      cg.block(`toIndexableKey(k: ${kName}):${ikName} {`, `}`, () => {
        if (index.kNullable && !index.ikNullable) {
          cg.println(`return ${irt}.notNull(k.key)`)
        } else {
          cg.println(`return k.key`)
        }
      })

      cg.println()
      cg.println("// Returns true if two keys are equal")
      cg.block(
        `keysEqual(k1: ${ikName}, k2: ${ikName}): boolean {`,
        `}`,
        () => {
          cg.println(`return k1 === k2`)
        }
      )

      cg.println()
      cg.println("// Extracts the key from the entity")
      cg.block(`toKey(e: ${eName}): ${kName} {`, `}`, () => {
        cg.println(`return ${baseName}ToKey(e)`)
      })

      cg.println()
      cg.println(`// Creates the set of secondary indexes`)
      cg.block(
        `createSecondaryIndex(key: ${ikName}): ${i2Name}Impl {`,
        `}`,
        () => {
          if (parentIndex != null) {
            cg.println(`return new ${i2Name}Impl(this.parentValue, key)`)
          } else {
            cg.println(`return new ${i2Name}Impl(key)`)
          }
        }
      )

      cg.println()
      cg.println(`// Return the key for the next level of secondary indexes`)
      cg.block(`getNextKey(key: ${kName}): ${k2Name} {`, `}`, () => {
        cg.println(`return key.nextKey`)
      })

      cg.println()
      cg.println("// Flag if the index's keys should be sorted")
      cg.block(`get sortKeys(): boolean {`, `}`, () => {
        cg.println(`return ${index.sortKeys !== "SortKeysNone"}`)
      })

      cg.println()
      cg.println("// The compare function for the index's sorted keys")
      cg.block(
        `compare(k1: ${ikName}, k2: ${ikName}): ${irt}.SortKeyOrdering {`,
        `}`,
        () => {
          switch (index.sortKeys) {
            case "SortKeysNone":
              cg.println(`throw new Error("Unexpected call for unsorted keys")`)
              break
            case "SortKeysAsc":
              cg.println(`return ${irt}.${index.sortKeysCompareFnc}(k1, k2)`)
              break
            case "SortKeysDesc":
              cg.println(`return ${irt}.${index.sortKeysCompareFnc}(k2, k1)`)
              break
          }
        }
      )

      if (parentIndex != null) {
        cg.println()
        cg.println(
          `// Modifies an item's properties so that it will be found in this index`
        )
        cg.block(`onAdd(e: ${eName}) {`, `}`, () => {
          cg.println(`this.parentValue.add(e)`)
        })
        cg.println()
        cg.println(
          `// Modifies an item's properties so that it will no longer be in this index`
        )
        cg.block(`onRemove(e: ${eName}) {`, `}`, () => {
          cg.println(`this.parentValue.remove(e)`)
        })
      }
    })

    cg.println()
    cg.println("// The index as presented to the application")
    cg.println(`type ${baseName} =`)
    cg.indent(() => {
      cg.println(`${irt}.Mapped<${ikName}, ${i2Name}, ${eName}>`)
      cg.println(`& ${irt}.ItemSetMutations<${eName}>`)
      if (index.sortKeysCompareFnc != null) {
        cg.println(`& ${irt}.SortedKeys<${ikName}, ${i2Name}>`)
      }
    })

    cg.println()
    cg.println("// The index as used internally")
    cg.println(`type Mutable${baseName} =`)
    cg.indent(() => {
      cg.println(`${baseName}`)
      cg.println(`& ${irt}.IndexMutations<${eName}, ${kName}>`)
    })

    cg.println()
    cg.println("// The index creation function")
    if (parentIndex != null) {
      cg.block(
        `function create${baseName}(parentValue: ${parentIndex.baseName}ValueImpl, key: ${parentIndex.baseName}IK):Mutable${baseName} {`,
        `}`,
        () => {
          cg.println(`const config = new ${baseName}Config(parentValue, key)`)
          cg.println(`return ${irt}.createManyHashIndex(config)`)
        }
      )
    } else {
      cg.block(`function create${baseName}():Mutable${baseName} {`, `}`, () => {
        cg.println(`const config = new ${baseName}Config()`)
        cg.println(`return ${irt}.createManyHashIndex(config)`)
      })
    }

    // Recursively generate the secondary indexes
    for (const secondaryIndex of index.secondaryIndexes) {
      this.generateEntityIndex(sourceFile, secondaryIndex.index, index, cg)
    }
  }

  generateEntitySortedIndex(
    sourceFile: TS.EntitySourceFile,
    index: TS.EntitySortedIndex,
    parentIndex: TS.EntityManyMappedIndex | null,
    cg: Codegen
  ) {
    const baseName = index.baseName
    const kName = `${baseName}K`
    const ikName = `${baseName}IK`
    const eName = sourceFile.entityClassName
    const irt = index.runtimeImport

    cg.println()
    cg.println("// The key extracted from the entity")
    cg.block(`export interface ${kName} {`, `}`, () => {
      for (const p of index.properties) {
        cg.print(`${p.propertyName}: `)
        this.generateType(sourceFile, p.kType, cg, p.kNullable)
        cg.println()
      }
    })

    cg.println()
    cg.println("// The indexable key")
    cg.block(`export interface ${ikName} {`, `}`, () => {
      for (const p of index.properties) {
        cg.print(`${p.propertyName}: `)
        this.generateType(sourceFile, p.ikType, cg, p.ikNullable)
        cg.println()
      }
    })

    cg.println()
    cg.println(
      "// Returns true if the key can be turned into an indexable key and included in the index"
    )
    cg.block(`const ${baseName}IsIndexable = (k: ${kName}) => {`, `}`, () => {
      for (const p of index.properties) {
        if (p.kNullable && !p.ikNullable) {
          cg.block(`if (k.${p.propertyName} == null) {`, `}`, () => {
            cg.println(`return false`)
          })
        }
      }
      cg.println(`return true`)
    })

    cg.println()
    cg.println("// Extracts the key from the entity")
    cg.block(
      `export const ${baseName}ToKey = (e: ${eName}): ${kName} => {`,
      `}`,
      () => {
        cg.block(`return {`, `}`, () => {
          for (const p of index.properties) {
            cg.println(`${p.propertyName}: e.${p.propertyName},`)
          }
        })
      }
    )

    cg.println()
    cg.println("// The configuration for the index")
    cg.print(
      `class ${baseName}Config implements ${irt}.SortIndexConfig<${kName}, ${ikName}, ${eName}>`
    )
    cg.block(` {`, `}`, () => {
      cg.print(`constructor(`)
      if (parentIndex != null) {
        cg.print(`public parentValue: ${parentIndex.baseName}ValueImpl`)
        cg.print(`, public key: ${parentIndex.baseName}IK`)
      }
      cg.print(`)`)
      cg.block(` {`, `}`, () => {})

      cg.println()
      cg.println(
        "// Returns true if the key can be turned into an indexable key and included in the index"
      )
      cg.block(`isIndexable(k: ${kName}): boolean {`, `}`, () => {
        cg.println(`return ${baseName}IsIndexable(k)`)
      })

      cg.println()
      cg.println("// Converts the key to an indexable key")
      cg.block(`toIndexableKey(k: ${kName}):${ikName} {`, `}`, () => {
        cg.block(`return {`, `}`, () => {
          for (const p of index.properties) {
            cg.print(`${p.propertyName}: `)
            if (p.kNullable && !p.ikNullable) {
              cg.println(`${irt}.notNull(k.${p.propertyName}),`)
            } else {
              cg.println(`k.${p.propertyName},`)
            }
          }
        })
      })

      cg.println()
      cg.println("// Returns true if two keys are equal")
      cg.block(
        `keysEqual(k1: ${ikName}, k2: ${ikName}): boolean {`,
        `}`,
        () => {
          for (const p of index.properties) {
            cg.block(
              `if (k1.${p.propertyName} !== k2.${p.propertyName}) {`,
              `}`,
              () => {
                cg.println("return false")
              }
            )
          }
          cg.println(`return true`)
        }
      )

      cg.println()
      cg.println("// Extracts the key from the entity")
      cg.block(`toKey(e: ${eName}): ${kName} {`, `}`, () => {
        cg.println(`return ${baseName}ToKey(e)`)
      })

      cg.println()
      cg.println("// Compares two keys for sort ordering")
      cg.block(
        `compare(k1: ${ikName}, k2: ${ikName}): ${irt}.SortKeyOrdering {`,
        `}`,
        () => {
          for (const p of index.properties) {
            cg.block(`{`, `}`, () => {
              cg.print(`const cmp = ${irt}.${p.compareFnc}`)
              if (p.direction === "desc") {
                cg.println(`(k2.${p.propertyName}, k1.${p.propertyName})`)
              } else {
                cg.println(`(k1.${p.propertyName}, k2.${p.propertyName})`)
              }
              cg.println(
                `if (cmp != ${irt}.SortKeyOrdering.KEY1_EQUALS_KEY2) {`
              )
              cg.println(`  return cmp`)
              cg.println(`}`)
            })
          }
          cg.println(`return ${irt}.SortKeyOrdering.KEY1_EQUALS_KEY2`)
        }
      )

      if (parentIndex != null) {
        cg.println()
        cg.println(
          `// Modifies an item's properties so that it will be found in this index`
        )
        cg.block(`onAdd(e: ${eName}) {`, `}`, () => {
          cg.println(`this.parentValue.add(e)`)
        })
        cg.println()
        cg.println(
          `// Modifies an item's properties so that it will no longer be in this index`
        )
        cg.block(`onRemove(e: ${eName}) {`, `}`, () => {
          cg.println(`this.parentValue.remove(e)`)
        })
      }
    })

    cg.println()
    cg.println("// The index as presented to the application")
    cg.println(`type ${baseName} =`)
    cg.indent(() => {
      cg.println(`${irt}.Sorted<${ikName}, ${eName}>`)
      cg.println(`& ${irt}.ItemSetMutations<${eName}>`)
    })

    cg.println()
    cg.println("// The index as used internally")
    cg.println(`type Mutable${baseName} =`)
    cg.indent(() => {
      cg.println(`${baseName}`)
      cg.println(`& ${irt}.IndexMutations<${eName}, ${kName}>`)
    })

    cg.println()
    cg.println("// The index creation function")
    if (parentIndex != null) {
      cg.block(
        `function create${baseName}(parentValue: ${parentIndex.baseName}ValueImpl, key: ${parentIndex.baseName}IK):Mutable${baseName} {`,
        `}`,
        () => {
          cg.println(`const config = new ${baseName}Config(parentValue, key)`)
          cg.println(`return ${irt}.createSortIndex(config)`)
        }
      )
    } else {
      cg.block(`function create${baseName}():Mutable${baseName} {`, `}`, () => {
        cg.println(`const config = new ${baseName}Config()`)
        cg.println(`return ${irt}.createSortIndex(config)`)
      })
    }
  }

  generateModelIndexSourceFile(
    sourceFile: TS.ModelIndexSourceFile,
    cg: Codegen
  ) {
    cg.println(`export * from "./entities/index"`)
    cg.println(`export * from "./Model"`)
  }

  generateDomainEntitiesSourceFile(
    sourceFile: TS.DomainEntitiesSourceFile,
    cg: Codegen
  ) {
    const irt = sourceFile.runtimeImport
    const modelImport = sourceFile.modelImport
    cg.block(
      `export class DomainEntities extends ${irt}.DomainEntitiesBase<${modelImport}> {`,
      `}`,
      () => {
        for (const entitiesClass of sourceFile.entitiesClasses) {
          cg.println(
            `_${entitiesClass.name}: ${entitiesClass.entitiesClassName} | null = null`
          )
        }
        for (const domain of sourceFile.domains) {
          cg.println(
            `_${domain.name}: ${domain.domainEntitiesClassName} | null = null`
          )
        }
        cg.println()
        cg.block(`constructor(__model: ${modelImport}) {`, `}`, () => {
          cg.println(`super(__model)`)
        })
        for (const entitiesClass of sourceFile.entitiesClasses) {
          cg.println()
          cg.block(
            `get ${entitiesClass.name}(): ${entitiesClass.entitiesClassName} {`,
            `}`,
            () => {
              cg.block(
                `if (this._${entitiesClass.name} == null) {`,
                `}`,
                () => {
                  cg.println(
                    `this._${entitiesClass.name} = new ${entitiesClass.entitiesClassName}(this.__model)`
                  )
                }
              )
              cg.println(`return this._${entitiesClass.name}`)
            }
          )
        }
        for (const domain of sourceFile.domains) {
          cg.println()
          cg.block(
            `get ${domain.name}(): ${domain.domainEntitiesClassName} {`,
            `}`,
            () => {
              cg.block(`if (this._${domain.name} == null) {`, `}`, () => {
                cg.println(
                  `this._${domain.name} = new ${domain.domainEntitiesClassName}(this.__model)`
                )
              })
              cg.println(`return this._${domain.name}`)
            }
          )
        }
      }
    )
  }

  generateModelSourceFile(sourceFile: TS.ModelSourceFile, cg: Codegen) {
    const irt = sourceFile.runtimeImport
    cg.block(`export class Model extends ${irt}.ModelBase {`, `}`, () => {
      cg.println(
        `_entities: ${sourceFile.domainEntitiesClassName} | null = null`
      )
      cg.println()
      cg.block(`constructor() {`, `}`, () => {
        cg.println(`super()`)
      })
      cg.println()
      cg.block(
        `get entities():${sourceFile.domainEntitiesClassName} {`,
        `}`,
        () => {
          cg.block(`if (this._entities == null) {`, `}`, () => {
            cg.println(
              `this._entities = new ${sourceFile.domainEntitiesClassName}(this)`
            )
          })
          cg.println(`return this._entities`)
        }
      )
    })
  }
}
