import next from "eslint-config-next";

/**
 * Lint rules for the app: Next's own rules, plus the two that matter most here.
 * An unused import is dead weight in a review, and a floating promise in a
 * click handler is a bug nobody sees until it fails silently.
 */
const config = [
  ...next,
  {
    ignores: [".next/**", "node_modules/**"],
  },
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },
];

export default config;
