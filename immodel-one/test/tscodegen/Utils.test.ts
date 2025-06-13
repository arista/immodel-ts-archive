import {describe, it, beforeEach} from "node:test"
import assert from "node:assert"
import {
  relativizeFilename,
  removeExtension,
} from "../../src/lib/tscodegen/Utils.js"

export async function test() {
  console.log(`*** etnering test!!!`)
  await describe("Utils", async () => {
    describe("relativizeFilename", () => {
      it("should handle a name with some parts in common", () => {
        assert.strictEqual(
          relativizeFilename("p1/p2/p3/p4/c.name", "p1/p2/p5/d.name"),
          "../../p5/d.name"
        )
      })
      it("should handle a name in the same directory", () => {
        assert.strictEqual(
          relativizeFilename("p1/p2/p3/p4/c.name", "p1/p2/p3/p4/d.name"),
          "./d.name"
        )
      })
      it("should handle no parts in common", () => {
        assert.strictEqual(
          relativizeFilename("p1/p2/p3/p4/c.name", "a1/a2/d.name"),
          "../../../../a1/a2/d.name"
        )
      })
      it("should handle top-level names", () => {
        assert.strictEqual(relativizeFilename("c.name", "d.name"), "./d.name")
      })
      it("should relative to top-level name", () => {
        assert.strictEqual(
          relativizeFilename("c.name", "a1/a2/d.name"),
          "./a1/a2/d.name"
        )
      })
    })
    describe("removeExtension", () => {
      it("should remove an extension", () => {
        assert.strictEqual(removeExtension("xyz.ts"), "xyz")
      })
      it("should remove an extension after slash", () => {
        assert.strictEqual(removeExtension("a/b/c/xyz.ts"), "a/b/c/xyz")
      })
      it("should not remove an extension before slash", () => {
        assert.strictEqual(removeExtension("a/b/c.d/xyz"), "a/b/c.d/xyz")
      })
      it("should not remove an extension before slash, even with dot before", () => {
        assert.strictEqual(removeExtension("a/b/c.d/xyz.ts"), "a/b/c.d/xyz")
      })
      it("should not change a file with no extension", () => {
        assert.strictEqual(removeExtension("a/b/c"), "a/b/c")
      })
      it("should handle empty cases", () => {
        assert.strictEqual(removeExtension(".abc"), "")
        assert.strictEqual(removeExtension("abc."), "abc")
        assert.strictEqual(removeExtension(""), "")
        assert.strictEqual(removeExtension("."), "")
      })
    })
  })
  console.log(`*** exitting test!!!`)
}
