import {AST} from "../index"
import * as parser from "../../../build/ModelDefParser"

export interface ModelParserContext {
  filename: string
}

export class ModelParser {
  static parse(input:string, ctx: ModelParserContext|null = null): AST.ASTParsedFile {
    const ret = parser.parse(input) as AST.ASTParsedFile

    // Set the filename on all the parsed locations
    const filename = (ctx == null) ? null : ctx.filename
    for(const obj of ret.locationByObject.values()) {
      obj.start.filename = filename
      obj.end.filename = filename
    }
    
    return ret
  }
}
