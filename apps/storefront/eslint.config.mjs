import nextVitals from "eslint-config-next/core-web-vitals"
import nextTypescript from "eslint-config-next/typescript"

/** @type {import('eslint').Linter.Config[]} */
const eslintConfig = [
  ...nextVitals,
  ...nextTypescript,
  {
    ignores: [
      ".next/",
      "next-env.d.ts",
      "node_modules/",
      "dist/",
      "out/",
    ],
  },
]

export default eslintConfig
