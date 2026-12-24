import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import jsxUsage from "./scripts/eslint-jsx-usage.js";

export default [
  { ignores: ["dist", "android/app/build", "android/app/src/main/assets/public", "ios/App/App/public", "node_modules"] },
  {
    files: ["**/*.{js,jsx,mjs}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
      local: { rules: { "jsx-uses-vars": jsxUsage } },
    },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      "local/jsx-uses-vars": "error",
      "react-refresh/only-export-components": ["warn", {
        allowConstantExport: true,
        allowExportNames: [
          "badgeVariants", "buttonVariants", "useFormField", "navigationMenuTriggerStyle",
          "useSidebar", "toast", "toggleVariants", "useAuth", "useXP",
        ],
      }],
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
];
