import {runESBuild} from "./esbuild.base.mjs"

await runESBuild([
  { entryPoint: "./test/test.ts", outfile: "./dist/test/test.es.js" },
])
