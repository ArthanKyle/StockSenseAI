import js from "@eslint/js";
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import typescriptParser from "@typescript-eslint/parser";

const RECOMMENDED_TYPESCRIPT_RULES = {
  "@typescript-eslint/adjacent-overload-signatures": "error",
  "@typescript-eslint/no-explicit-any": "error",
  "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }],
  "@typescript-eslint/explicit-function-return-type": "error"
};

export default [
  js.configs.recommended,
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: "module"
      },
      globals: {
        process: "readonly",
        console: "readonly",
        module: "readonly",
        exports: "readonly"
      }
    },
    plugins: {
      "@typescript-eslint": typescriptEslint
    },
    rules: RECOMMENDED_TYPESCRIPT_RULES
  },
  {
    ignores: ["dist", "node_modules", "*.js"]
  }
];