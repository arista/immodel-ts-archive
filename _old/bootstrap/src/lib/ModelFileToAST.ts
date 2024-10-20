import * as AST from "./AST"
import * as parser from "../../build/ModelFileParser"

export interface BootstrapParserContext {
  filename: string
}

export class ModelFileToAST {
  static parse(input: string): AST.ModelFile {
    const ret = parser.parse(input, {}) as AST.GrammarRoot
    return ret.root
  }
}
