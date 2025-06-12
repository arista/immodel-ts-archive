import * as AST from "./AST"
import * as parser from "../../build/lib/peg/ModelFileGrammar.es"

export class ParseModelFileToAST {
  static parse(input: string): AST.ModelFile {
    const ret = parser.parse(input, {}) as AST.GrammarRoot
    return ret.root
  }
}
