import * as AST from "./AST"
import * as parser from "../../build/ModelFileParser"

export class ParseModelFileToAST {
  static parse(input: string): AST.ModelFile {
    const ret = parser.parse(input, {}) as AST.GrammarRoot
    console.log(JSON.stringify(ret, null, 2))
    return ret.root
  }
}
