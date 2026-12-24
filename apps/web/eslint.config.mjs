import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

const TESTS = ["**/*.test.ts"];

// Patterns use gitignore syntax, where an unescaped leading "#" starts a comment.
const NO_ROUTES = {
  group: ["\\#/routes/**"],
  message: "Dependencies point one way: routes -> features -> shared.",
};
const NO_SQL = {
  group: ["drizzle-orm", "drizzle-orm/**", "postgres"],
  message: "Only *.queries.server.ts files and src/shared/db contain queries.",
};
const NO_DB_CLIENT = {
  group: ["\\#/shared/db/client", "\\#/shared/db/schema"],
  message: "Services do not build queries. Import a named function from a *.queries.server.ts file.",
};
const NO_QUERIES = {
  group: ["**/*.queries.server", "\\#/shared/db/**"],
  message: "Entry points and browser code do not query the database. Call a service of the feature.",
};
const NO_SERVICES = {
  group: ["**/*.service"],
  message: "Only routes call services. Browser code goes through an endpoint, and a route combines services.",
};
const NO_ADAPTERS = {
  group: ["**/google-drive", "**/dropbox", "**/bunny", "**/midtrans"],
  message: "Only services talk to vendors.",
};
const NO_FRAMEWORK = {
  group: ["@tanstack/react-start", "@tanstack/react-start/**", "@tanstack/react-router"],
  message: "Services and queries do not know the framework. Build the response in the route.",
};

const restrict = (...patterns) => ({ "no-restricted-imports": ["error", { patterns }] });

const eslintConfig = defineConfig([
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  globalIgnores([
    ".output/**",
    ".vercel/**",
    ".tanstack/**",
    "src/routeTree.gen.ts",
    // A copy of the gif.js worker, which the shared editor loads by its path.
    "public/assets/vendor/**",
  ]),
  // Honour the underscore convention the codebase already uses for
  // deliberately-unused bindings (e.g. `_request` in handlers that ignore it).
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
  // Import rules from docs/standards/architecture.md. tests/architecture.test.ts
  // checks that features stay apart; these zones check who may reach the
  // database, the vendors and the server. The last matching zone wins.
  {
    files: ["src/features/**", "src/shared/**"],
    ignores: TESTS,
    rules: restrict(NO_ROUTES, NO_SQL),
  },
  {
    files: ["src/features/**/*.queries.server.ts", "src/shared/db/**"],
    ignores: TESTS,
    rules: restrict(NO_ROUTES, NO_SERVICES, NO_FRAMEWORK, NO_ADAPTERS),
  },
  {
    files: ["src/features/**/*.service.ts"],
    ignores: TESTS,
    rules: restrict(NO_ROUTES, NO_SQL, NO_SERVICES, NO_FRAMEWORK, NO_DB_CLIENT),
  },
  {
    files: [
      "src/features/**/*.tsx",
      "src/features/**/use-*.ts",
      "src/features/recording/**",
      "src/shared/ui/**",
      "src/shared/upload/**",
      "src/shared/http/api-fetch.ts",
    ],
    ignores: TESTS,
    rules: restrict(NO_ROUTES, NO_SQL, NO_SERVICES, NO_QUERIES, NO_ADAPTERS),
  },
  // Vite removes server code from what the browser gets, and the build fails when a
  // service or a query is left in it (importProtection in vite.config.ts).
  {
    files: ["src/routes/**"],
    rules: restrict(NO_SQL, NO_QUERIES, NO_ADAPTERS),
  },
]);

export default eslintConfig;
