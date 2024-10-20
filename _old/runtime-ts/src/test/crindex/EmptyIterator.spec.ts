import {EmptyIterator} from "@lib/crindex/EmptyIterator"

describe("EmptyIterator", () => {
  it("should generate no elements", () => {
    expect(Array.from(new EmptyIterator())).toEqual([])
  })
})
