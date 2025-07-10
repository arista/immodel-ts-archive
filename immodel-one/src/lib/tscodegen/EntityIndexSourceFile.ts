import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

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
        this.generateAdd()

        if (this.namedIndex.isDefaultSubindex) {
          this.generateSiblingSubindexes()
        }
      }
    )
    if (index instanceof IM.KeyedIndex) {
      this.p()
      this.generateIndexKey(index)
    }
    this.p()
    this.generateAddProps()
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
      const p = keyProperties[0]!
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
      this.p()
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

  generateAdd() {
    // If all of the key properties are mutable, then allow an
    // already-created entity to be added.  Otherwise, only allow the
    // entity to be added by its props (which won't include the key
    // properties, since those will be set automatically when added to
    // the index)
    if (this.areAllFixedKeyPropertiesMutable(this.namedIndex)) {
      this.p(
        `add(entity: ${this.entityName} | ${this.entityName}AddProps): void`
      )
    } else {
      this.p(`add(entity: ${this.entityName}AddProps): void`)
    }
  }

  generateAddProps() {
    this.b(`export interface ${this.entityName}AddProps {`, `}`, () => {
      for (const property of this.entity.properties) {
        if (!this.isFixedKeyProperty(this.namedIndex, property)) {
          const propStr = this.generateConstructProp(property)
          if (propStr != null) {
            this.p(propStr)
          }
        }
      }
    })
  }

  // The "fixed keys" of an index are those properties that must have
  // a particular value in order for the entity to appear in the
  // index.  For example, if a HashMap index on property "name", has a
  // subindex HashSet, then the HashSet has "name" as a fixed key -
  // all the entities in each HashSet subindex will have the same
  // "name".
  isFixedKeyProperty(index: IM.NamedIndex, prop: IM.Property): boolean {
    // If this is a subindex, check the parent index's key properties
    if (index instanceof IM.SubIndex) {
      return this.isFixedKeyPropertyOfParent(index, prop)
    } else {
      return false
    }
  }

  isFixedKeyPropertyOfParent(index: IM.NamedIndex, prop: IM.Property): boolean {
    // Include all the fixed keys from all ancestor indexes
    if (index instanceof IM.SubIndex) {
      if (this.isFixedKeyPropertyOfParent(index.parentIndex, prop)) {
        return true
      }
    }

    // Otherwise, check the index's key properties
    const ix = index.index
    if (ix instanceof IM.KeyedIndex) {
      for (const keyProp of ix.keyProperties) {
        if (keyProp.property === prop) {
          return true
        }
      }
    }
    return false
  }

  // The "add" method can't be implemented unless all the fixed key
  // properties are mutable
  areAllFixedKeyPropertiesMutable(index: IM.NamedIndex): boolean {
    // If this is a subindex, check the parent index's key properties
    if (index instanceof IM.SubIndex) {
      return this.areAllFixedKeyPropertiesOfParentMutable(index.parentIndex)
    } else {
      return true
    }
  }

  areAllFixedKeyPropertiesOfParentMutable(index: IM.NamedIndex): boolean {
    // If this is a subindex, check the parent index's key properties
    if (index instanceof IM.SubIndex) {
      if (!this.areAllFixedKeyPropertiesMutable(index.parentIndex)) {
        return false
      }
    }

    // Otherwise, check the index's key properties
    const ix = index.index
    if (ix instanceof IM.KeyedIndex) {
      for (const keyProp of ix.keyProperties) {
        if (!keyProp.property.mutable) {
          return false
        }
      }
    }
    return true
  }
}
