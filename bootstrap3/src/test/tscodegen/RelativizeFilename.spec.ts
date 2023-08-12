import {relativizeFilename} from "@lib/tscodegen/RelativizeFilename"

describe("relativizeFilename", () => {
  it("should handle a name with some parts in common", ()=>{
    expect(relativizeFilename("p1/p2/p3/p4/c.name", "p1/p2/p5/d.name")).toBe("../../p5/d.name")
  })
  it("should handle a name in the same directory", ()=>{
    expect(relativizeFilename("p1/p2/p3/p4/c.name", "p1/p2/p3/p4/d.name")).toBe("./d.name")
  })
  it("should handle no parts in common", ()=>{
    expect(relativizeFilename("p1/p2/p3/p4/c.name", "a1/a2/d.name")).toBe("../../../../a1/a2/d.name")
  })
  it("should handle top-level names", ()=>{
    expect(relativizeFilename("c.name", "d.name")).toBe("./d.name")
  })
  it("should relative to top-level name", ()=>{
    expect(relativizeFilename("c.name", "a1/a2/d.name")).toBe("./a1/a2/d.name")
  })
})
