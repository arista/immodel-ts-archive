import {runESBuild} from "./esbuild.base.mjs"

await runESBuild([
  { name: "test", entryPoint: "./test/test.ts", outfile: "./dist/test/test.es.js" },
])
