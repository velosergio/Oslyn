import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // ESLint 10: RuleContext ya no expone getFilename(); eslint-plugin-react 7.37.x
  // sigue usándolo en "version: detect". Versión fija evita esa ruta (issue jsx-eslint#3977).
  {
    settings: {
      react: {
        version: "19.2",
      },
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Hooks/scripts CommonJS del skill Maestro (no alineados con reglas TS del app).
    ".agents/**",
  ]),
]);

export default eslintConfig;
