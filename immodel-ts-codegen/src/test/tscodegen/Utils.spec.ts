import {relativizeFilename} from "@lib/tscodegen/Utils.js"
import {removeExtension} from "@lib/tscodegen/Utils.js"

describe("Utils", () => {
  describe("relativizeFilename", () => {
    it("should handle a name with some parts in common", () => {
      expect(relativizeFilename("p1/p2/p3/p4/c.name", "p1/p2/p5/d.name")).toBe(
        "../../p5/d.name"
      )
    })
    it("should handle a name in the same directory", () => {
      expect(
        relativizeFilename("p1/p2/p3/p4/c.name", "p1/p2/p3/p4/d.name")
      ).toBe("./d.name")
    })
    it("should handle no parts in common", () => {
      expect(relativizeFilename("p1/p2/p3/p4/c.name", "a1/a2/d.name")).toBe(
        "../../../../a1/a2/d.name"
      )
    })
    it("should handle top-level names", () => {
      expect(relativizeFilename("c.name", "d.name")).toBe("./d.name")
    })
    it("should relative to top-level name", () => {
      expect(relativizeFilename("c.name", "a1/a2/d.name")).toBe(
        "./a1/a2/d.name"
      )
    })
  })
  describe("removeExtension", () => {
    it("should remove an extension", () => {
      expect(removeExtension("xyz.ts")).toBe("xyz")
    })
    it("should remove an extension after slash", () => {
      expect(removeExtension("a/b/c/xyz.ts")).toBe("a/b/c/xyz")
    })
    it("should not remove an extension before slash", () => {
      expect(removeExtension("a/b/c.d/xyz")).toBe("a/b/c.d/xyz")
    })
    it("should not remove an extension before slash, even with dot before", () => {
      expect(removeExtension("a/b/c.d/xyz.ts")).toBe("a/b/c.d/xyz")
    })
    it("should not change a file with no extension", () => {
      expect(removeExtension("a/b/c")).toBe("a/b/c")
    })
    it("should handle empty cases", () => {
      expect(removeExtension(".abc")).toBe("")
      expect(removeExtension("abc.")).toBe("abc")
      expect(removeExtension("")).toBe("")
      expect(removeExtension(".")).toBe("")
    })
  })
})
