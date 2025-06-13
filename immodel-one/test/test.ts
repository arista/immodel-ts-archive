import {describe, it, beforeEach} from "node:test"
import {test as test_Utils} from "./tscodegen/Utils.test"

console.log(`RUNNING TESTS!`)
await it("should run all tests", async () => {
  console.log(`*** starting test_Utils`)
  await test_Utils()
  console.log(`*** completed test_Utils`)
})
console.log(`RUNNING TESTS COMPLETE!`)
