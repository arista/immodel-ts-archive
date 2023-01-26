import {ModelParser, ASTToHModel, HModelToRModel, RM} from "@lib/index"
import {OutputTestHelper} from "@test/support/OutputTestHelper"
import fs from "fs"

describe("HModelToRModel", () => {
  describe("convertHModelToRModel", () => {
    it("should correctly parse various inputs", () => {
      const helper = new OutputTestHelper({
        outputDir: "build/test/model/HModelToRModel",
        expectedDir: "src/test/model/HModelToRModel/expected",
      })
      const srcDir = "src/test/model/HModelToRModel"

      function runTest(input: string, output: string) {
        const inputFile = `${srcDir}/${input}`
        const inputStr = fs.readFileSync(inputFile).toString()
        const parseResult = ModelParser.parse(inputStr).root
        const hresult = ASTToHModel.convertASTToHModel(parseResult)

        RM.clearEntities()
        const rresult = HModelToRModel.convertHModelToRModel(hresult)
        const rresultJson = RM.entitiesToJson()
        expect(helper.equalsExpectedJson(output, rresultJson)).toBe(true)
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
      // Relatonships
      runTest("test7.imm", "test7.json")
    })
  })
})
