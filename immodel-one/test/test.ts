import {describe, it, beforeEach} from "node:test"
import {test as test_Utils} from "./tscodegen/Utils.test"

await it("should run all tests", async () => {
  await test_Utils()
})
