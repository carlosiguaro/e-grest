import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "**/coverage/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "module",
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },
  // Archivos CommonJS (como .dependency-cruiser.cjs)
  {
    files: ["**/*.cjs"],
    languageOptions: {
      sourceType: "commonjs",
      globals: {
        ...globals.node,
      },
    },
  },
  // Scripts CLI de verificación
  {
    files: ["scripts/**/*.mjs"],
    rules: {
      "no-console": "off",
    },
  },
  // Prohibir localStorage para datos de negocio en slices y adaptadores de demo (DEMO §4)
  {
    files: ["apps/demo/src/adapters/**/*.ts", "packages/slices/**/*.ts"],
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "localStorage",
          message:
            "DEMO §4: Prohibido localStorage para datos de negocio. Usa Dexie/IndexedDB.",
        },
      ],
    },
  },
  // Pureza y determinismo estricto en domain/ y kernel/ (Anexo A #20)
  // Ubicado al final para que prevalezca sobre bloques más amplios.
  {
    files: ["packages/slices/*/domain/**/*.ts", "packages/kernel/**/*.ts"],
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message: "Prohibido I/O de red en dominio puro o kernel.",
        },
        {
          name: "localStorage",
          message: "Prohibido almacenamiento de navegador en dominio puro.",
        },
        {
          name: "sessionStorage",
          message: "Prohibido almacenamiento de navegador en dominio puro.",
        },
        { name: "window", message: "Prohibido acceso al DOM en dominio puro." },
        {
          name: "document",
          message: "Prohibido acceso al DOM en dominio puro.",
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message:
            "Anexo A #20: Prohibido Date.now() en dominio/kernel. Inyecta el puerto Clock.",
        },
        {
          selector: "NewExpression[callee.name='Date']",
          message:
            "Anexo A #20: Prohibido new Date() en dominio/kernel. Usa Clock y strings ISO/LocalDate.",
        },
        {
          selector:
            "CallExpression[callee.object.name='Math'][callee.property.name='random']",
          message:
            "Prohibido Math.random() en dominio/kernel. Inyecta IdGenerator o PRNG.",
        },
      ],
    },
  },
);
