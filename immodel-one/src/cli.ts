import {Command as SampleCommand} from "./cli/commands/sample"
import {Command as GenerateTsModelCommand} from "./cli/commands/generate-ts-model"
import {Command as GenerateCommand} from "./cli/commands/generate"
import {Command as ParseToASTCommand} from "./cli/commands/parse-to-ast"
import {Command as TestCommand} from "./cli/commands/test"

export const COMMANDS = {
  sample: SampleCommand,
  "generate-ts-model": GenerateTsModelCommand,
  "generate": GenerateCommand,
  "parse-to-ast": ParseToASTCommand,
  test: TestCommand,
}
