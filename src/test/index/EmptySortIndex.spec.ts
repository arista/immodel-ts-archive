import {EmptySortIndex} from "@lib/index/EmptySortIndex"

describe("EmptySortIndex", () => {
  it("should return empty values", () => {
    const i = new EmptySortIndex<string, string>()
    expect(i.count).toBe(0)
    expect(i.empty).toBe(true)
    expect(Array.from(i.all)).toEqual([])
    expect(i.first).toBe(null)
    expect(i.last).toBe(null)
    expect(Array.from(i.range({}))).toEqual([])
    expect(i.toArray()).toEqual([])
  })
})
