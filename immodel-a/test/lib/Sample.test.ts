import {Sample} from "@lib/Sample"
import {describe, it, beforeEach} from "node:test"
import assert from "node:assert"

export function tests() {
  describe("Sample", () => {
    let o!: Sample
    beforeEach(() => {
      o = new Sample()
    })
    describe("add", () => {
      it("should add two numbers", () => {
        console.log(`running add test`)
        assert.equal(o.add(3, 4), 7)
      })
    })
  })
}
