import {SourceFile} from "./SourceFile"
import {Filenames} from "./Filenames"
import * as IM from "../IModel"

export class EntitySourceFile extends SourceFile {
  constructor(
    public entity: IM.Entity,
    model: IM.Model
  ) {
    super("EntitySourceFile.ts", Filenames.entity(entity), model)
  }

  doGenerate() {
    this.b(
      `export interface ${this.entity.name}${this.extendsDecl} {`,
      `}`,
      () => {
        // Generate declarations for the properties
        for (const property of this.entity.declaredProperties) {
          const nullableClause =
            property.requirement == "nullable" ? " | null" : ""
          const typeStr = this.generateType(property.type)
          const readonlyStr = property.readonly ? "readonly " : ""
          this.p(`${readonlyStr}${property.name}: ${typeStr}${nullableClause}`)
        }
        // Generate declarations for the relationships
        for (const relationship of this.entity.declaredRelationships) {
          const typeStr = this.generateRelationshipTypeStr(relationship)
          if (relationship.isSettable) {
            this.p(`${relationship.name}: ${typeStr}`)
          } else {
            this.p(`readonly ${relationship.name}: ${typeStr}`)
          }
        }
        this.p(`remove(): void`)
        // Generate the toJSON
        const jsonNames = [
          `${this.entity.name}Json`,
          ...this.entity.descendants.map((e) =>
            this.importFrom(Filenames.entity(e), `${e.name}Json`)
          ),
        ].join(" | ")
        this.p(`toJSON(): ${jsonNames}`)
      }
    )
    this.p()
    this.b(
      `export interface ${this.entity.name}ConstructProps${this.constructPropsExtendsDecl} {`,
      `}`,
      () => {
        for (const property of this.entity.declaredProperties) {
          if (!property.computed) {
            const requirement =
              property.requirement == "nullable" ||
              property.requirement == "nonNullAssertion" ||
              property.auto
                ? "?"
                : ""
            const nullableClause =
              property.requirement == "nullable" ||
              property.requirement == "nonNullAssertion"
                ? " | null"
                : ""
            const typeStr = this.generateType(property.type)
            this.p(
              `${property.name}${requirement}: ${typeStr}${nullableClause}`
            )
          }
        }
      }
    )
    this.p()
    this.b(
      `export interface ${this.entity.name}JsonProps${this.jsonExtendsDecl} {`,
      `}`,
      () => {
        const possibleTypes = [this.entity, ...this.entity.descendants].map(
          (e) => `"${e.fullName}"`
        )
        this.p(`"@type": ${possibleTypes.join(" | ")},`)
        for (const property of this.entity.declaredProperties) {
          if (!property.computed) {
            const nullableClause =
              property.requirement == "nullable" ||
              property.requirement == "nonNullAssertion"
                ? " | null"
                : ""
            const typeStr = this.generateType(property.type)
            this.p(`${property.name}: ${typeStr}${nullableClause}`)
          }
        }
      }
    )
    this.b(
      `export interface ${this.entity.name}Json extends ${this.entity.name}JsonProps {`,
      `}`,
      () => {
        this.p(`"@type": "${this.entity.fullName}"`)
      }
    )
  }

  get extendsDecl() {
    const e = this.entity.extendsEntity
    if (e != null) {
      const name = this.importFrom(Filenames.entity(e), e.name)
      return ` extends ${name}`
    } else {
      return ``
    }
  }

  get constructPropsExtendsDecl() {
    const e = this.entity.extendsEntity
    if (e != null) {
      const name = this.importFrom(
        Filenames.entity(e),
        `${e.name}ConstructProps`
      )
      return ` extends ${name}`
    } else {
      return ``
    }
  }

  get jsonExtendsDecl() {
    const e = this.entity.extendsEntity
    if (e != null) {
      const name = this.importFrom(Filenames.entity(e), `${e.name}JsonProps`)
      return ` extends ${name}`
    } else {
      return ``
    }
  }
}
