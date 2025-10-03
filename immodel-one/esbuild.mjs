import {runESBuild} from "./esbuild.base.mjs"

await runESBuild([
  { entryPoint: "./src/lib.ts", outfile: "./dist/lib/lib.es.js" },
  { entryPoint: "./src/cli.ts", outfile: "./dist/cli/cli.es.js" },
])
