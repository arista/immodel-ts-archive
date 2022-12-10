import {AST} from "../index"
import * as parser from "../../../build/ModelDefParser"

export class ModelParser {
  static parse(input:string): AST.ASTParsedFile {
    return parser.parse(input) as AST.ASTParsedFile
  }
}
