import {AST} from "../index"
import * as parser from "../../../build/ModelDefParser"

export interface ModelParserContext {
  filename: string
}

export class ModelParser {
  static parse(
    input: string,
    ctx: ModelParserContext | null = null
  ): AST.ASTParsedFile {
    const ret = parser.parse(input) as AST.ASTParsedFile
    return ret
  }
}
