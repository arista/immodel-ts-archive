import {describe, it, beforeEach} from "node:test"
import {tests as Sample_tests} from "@test/lib/Sample.test"
import {tests as Schema_tests} from "@test/lib/Schema.test"

describe("should run all tests", () => {
  Sample_tests()
  Schema_tests()
})
