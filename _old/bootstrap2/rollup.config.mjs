import typescript from "rollup-plugin-typescript2"
import commonjs from "@rollup/plugin-commonjs"
import resolve from "@rollup/plugin-node-resolve"
import fs from "fs"

const pkg = JSON.parse(fs.readFileSync(new URL("./package.json", import.meta.url)))
const extensions = [".js", ".jsx", ".ts", ".tsx"]
const input = "src/index.ts"

const plugins = [
  commonjs(),
  typescript({
    clean: true
  }),
]

export default [
  {
    input,
    output: {
      file: pkg.module,
      format: "esm",
      sourcemap: false,
    },
    plugins,
  },
  {
    input,
    output: {
      file: pkg.main,
      format: "cjs",
      sourcemap: false,
    },
    plugins,
  },
]
