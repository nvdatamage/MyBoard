import tseslint from "typescript-eslint"

export default tseslint.config(
  {
    ignores: ["dist", "src/routeTree.gen.ts", ".output", ".nitro", ".tanstack", "node_modules"],
  },
  ...tseslint.configs.recommended,
)
