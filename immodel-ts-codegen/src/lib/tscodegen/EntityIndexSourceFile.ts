import {SourceFile} from "./SourceFile.js"
import {Filenames} from "./Filenames.js"
import * as IM from "../IModel.js"

export class EntityIndexSourceFile extends SourceFile {
  entityName: string

  constructor(
    public entity: IM.Entity,
    public namedIndex: IM.NamedIndex,
    model: IM.Model
  ) {
    super(
      "EntityIndexSourceFile.ts",
      Filenames.entityIndex(entity, namedIndex),
      model
    )
    this.entityName = this.importFrom(
      Filenames.entity(entity),
      `${entity.name}`
    )
  }

  doGenerate() {
    const index = this.namedIndex.index
    const irt = this.IRTImport
    this.reserveName(`${this.namedIndex.name}Index`)
    const baseClass = this.indexBaseClass
    this.b(
      `export interface ${this.namedIndex.name}Index extends ${baseClass} {`,
      `}`,
      () => {
        if (this.namedIndex.isDefaultSubindex) {
          this.generateSiblingSubindexes()
        }
      }
    )
    this.p()
    if (index instanceof IM.KeyedIndex) {
      this.generateIndexKey(index)
    }
  }

  get indexBaseClass() {
    const irt = this.IRTImport
    return `${irt}.indexes.${this.indexBaseClassName}<${this.indexTypeParams}>`
  }

  get indexBaseClassName() {
    const index = this.namedIndex.index
    if (index instanceof IM.HashSetIndex) {
      return "HashSetIndex"
    } else if (index instanceof IM.ListSetIndex) {
      return "ListSetIndex"
    } else if (index instanceof IM.HashMapIndex) {
      return index.unique ? "UniqueHashMapIndex" : "ManyHashMapIndex"
    } else if (index instanceof IM.SortedListIndex) {
      return index.unique ? "UniqueSortedListIndex" : "ManySortedListIndex"
    } else if (index instanceof IM.BTreeIndex) {
      return index.unique ? "UniqueBTreeIndex" : "ManyBTreeIndex"
    } else {
      throw new Error(`Unknown index class`)
    }
  }

  get indexTypeParams() {
    const index = this.namedIndex.index
    if (index instanceof IM.UnkeyedIndex) {
      return `${this.entityName}`
    } else if (index instanceof IM.KeyedIndex) {
      if (index.unique) {
        return `${this.entityName}, IndexKey`
      } else {
        const defaultSubindex = index.defaultSubindex
        const valueName = this.importFrom(
          Filenames.entityIndex(this.entity, defaultSubindex),
          `defaultIndex`
        )
        return `${this.entityName}, IndexKey, ${valueName}`
      }
    } else {
      throw new Error(`Unknown index class`)
    }
  }

  generateIndexKey(index: IM.KeyedIndex) {
    const keyProperties = index.keyProperties
    if (keyProperties.length === 1) {
      const p = keyProperties[0]
      this.p(`export type IndexKey = ${this.keyPropertyType(p)}`)
    } else {
      this.b(`export interface IndexKey {`, `}`, () => {
        for (const p of keyProperties) {
          this.p(`${p.property.name}: ${this.keyPropertyType(p)}`)
        }
      })
    }
  }

  generateSiblingSubindexes() {
    if (this.namedIndex.siblingSubindexes.length > 0) {
      this.p(`// Additional subindexes`)
      for (const subindex of this.namedIndex.siblingSubindexes) {
        const subindexFile = Filenames.entityIndex(this.entity, subindex)
        const subindexClassName = this.importFrom(
          subindexFile,
          `${subindex.name}Index`
        )
        this.p(`${subindex.name}: ${subindexClassName}`)
      }
    }
  }
}
