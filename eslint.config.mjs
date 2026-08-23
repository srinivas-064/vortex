import { baseConfig } from "@kgp/eslint-config/base";

/**
 * Root ESLint config. Each app/package layers its own config on top; this one
 * only covers loose files at the repo root.
 *
 * The legacy `client/` and `server/` directories are ignored: they are plain
 * JavaScript, are being retired, and linting them with type-aware rules would
 * produce thousands of irrelevant errors.
 */
export default [
  {
    ignores: [
      "client/**",
      "server/**",
      "**/node_modules/**",
      "**/.next/**",
      "**/dist/**",
      "**/.turbo/**",
    ],
  },
  ...baseConfig,
];
