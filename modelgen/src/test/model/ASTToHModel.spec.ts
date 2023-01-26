import {ModelParser, ASTToHModel} from "@lib/index"
import {OutputTestHelper} from "@test/support/OutputTestHelper"
import fs from "fs"

describe("ASTToHModel", () => {
  describe("parser", () => {
    it("should correctly parse various inputs", () => {
      const helper = new OutputTestHelper({
        outputDir: "build/test/model/ASTToHModel",
        expectedDir: "src/test/model/ASTToHModel/expected",
      })
      const srcDir = "src/test/model/ASTToHModel"

      function runTest(input: string, output: string) {
        const inputFile = `${srcDir}/${input}`
        const inputStr = fs.readFileSync(inputFile).toString()
        const parseResult = ModelParser.parse(inputStr).root
        const result = ASTToHModel.convertASTToHModel(parseResult)
        expect(helper.equalsExpectedJson(output, result)).toBe(true)
      }

      // Empty file
      runTest("test1.imm", "test1.json")
      // Just one empty entity definition
      runTest("test2.imm", "test2.json")
      // A couple empty entity definitions
      runTest("test3.imm", "test3.json")
      // Some nested packages
      runTest("test4.imm", "test4.json")
      // Properties
      runTest("test5.imm", "test5.json")
      // Indexes
      runTest("test6.imm", "test6.json")
      // Relationships
      runTest("test7.imm", "test7.json")
    })
  })
})
