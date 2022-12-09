import {EmptyIterator} from "@lib/index/EmptyIterator"

describe("EmptyIterator", () => {
  it("should generate no elements", () => {
    expect(Array.from(new EmptyIterator())).toEqual([])
  })
})
