import {ModelParser} from "@lib/index"
import {OutputTestHelper} from "@test/support/OutputTestHelper"
import fs from "fs"

describe("ModelParser", () => {
  describe("parser", () => {
    it("should correctly parse various inputs", () => {
      const helper = new OutputTestHelper({
        outputDir: "build/test/parser/ModelParser",
        expectedDir: "src/test/parser/ModelParser/expected",
      })
      const srcDir = "src/test/parser/ModelParser"

      function runTest(input: string, output: string) {
        const inputFile = `${srcDir}/${input}`
        const inputStr = fs.readFileSync(inputFile).toString()
        const result = ModelParser.parse(inputStr).root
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
      // Some properties
      runTest("test5.imm", "test5.json")
      // Indexes
      runTest("test6.imm", "test6.json")
      // Relationships
      runTest("test7.imm", "test7.json")
    })
  })
})
