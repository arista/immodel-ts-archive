import {AST} from "../index"
import * as parser from "../../../build/ModelDefParser"

export class ModelParser {
  static parse(input:string): AST.ASTDefsFile {
    return parser.parse(input) as AST.ASTDefsFile
  }
}
