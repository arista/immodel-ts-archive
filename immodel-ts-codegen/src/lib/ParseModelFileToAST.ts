import * as AST from "./AST.js"
import * as parser from "./peg/ModelFileGrammar.js"

export class ParseModelFileToAST {
  static parse(input: string): AST.ModelFile {
    const ret = parser.parse(input, {}) as AST.GrammarRoot
    return ret.root
  }
}
