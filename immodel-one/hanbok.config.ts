import {defineConfig} from "hanbok/tools"

export default defineConfig({
  type: "App",
  name: "immodel-ts",
  features: {
    lib: [
      {name: "lib"},
      {name: "cli"},
    ],
    test: true,
  },
})
