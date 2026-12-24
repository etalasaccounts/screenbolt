import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const TESTS = ["**/*.test.ts"];

// Patterns use gitignore syntax, where a leading "#" starts a comment unless it is escaped.
// Patterns use gitignore syntax, where an unescaped leading "#" starts a comment.
const NO_APP = {
  group: ["\\#/app/**"],
  message: "Dependencies point one way: app -> features -> shared.",
};
const NO_SQL = {
  group: ["drizzle-orm", "drizzle-orm/**", "postgres"],
  message: "Only *.queries.ts files and src/shared/db contain queries.",
};
const NO_DB_CLIENT = {
  group: ["\\#/shared/db/client", "\\#/shared/db/schema"],
  message: "Services do not build queries. Import a named function from a *.queries.ts file.",
};
const NO_QUERIES = {
  group: ["**/*.queries", "\\#/shared/db/**"],
  message: "Entry points and browser code do not query the database. Call a service of the feature.",
};
const NO_SERVICES = {
  group: ["**/*.service"],
  message: "Only server entry points in src/app call services. Browser code goes through an API route, and a route combines services.",
};
const NO_ADAPTERS = {
  group: ["**/google-drive", "**/dropbox", "**/bunny", "**/midtrans"],
  message: "Only services talk to vendors.",
};
const NO_NEXT_SERVER = {
  group: ["next/server"],
  message: "Services and queries do not know the framework. Build the response in the route.",
};

const restrict = (...patterns) => ({ "no-restricted-imports": ["error", { patterns }] });

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next (unanchored so a stray nested
    // .next from running a command in the wrong cwd doesn't get linted too):
    "**/.next/**",
    "**/out/**",
    "**/build/**",
    "next-env.d.ts",
    // Vendored third-party asset, not authored code -- see
    // docs/specs/07-shared-editor.md (copied from apps/extension's
    // src/assets/vendor/gif.js/gif.worker.js so the shared editor's GIF
    // export worker resolves the same /assets/vendor/... path on web).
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
    rules: restrict(NO_APP, NO_SQL),
  },
  {
    files: ["src/features/**/*.queries.ts", "src/shared/db/**"],
    ignores: TESTS,
    rules: restrict(NO_APP, NO_SERVICES, NO_NEXT_SERVER, NO_ADAPTERS),
  },
  {
    files: ["src/features/**/*.service.ts"],
    ignores: TESTS,
    rules: restrict(NO_APP, NO_SQL, NO_SERVICES, NO_NEXT_SERVER, NO_DB_CLIENT),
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
    rules: restrict(NO_APP, NO_SQL, NO_SERVICES, NO_QUERIES, NO_ADAPTERS),
  },
  {
    files: ["src/app/**"],
    rules: restrict(NO_SQL, NO_SERVICES, NO_QUERIES, NO_ADAPTERS),
  },
  // Server entry points call services directly. A "use client" page.tsx is the
  // one gap here, which review has to catch.
  {
    files: ["src/app/**/*.ts", "src/app/**/page.tsx", "src/app/**/layout.tsx"],
    rules: restrict(NO_SQL, NO_QUERIES, NO_ADAPTERS),
  },
  // Next.js wraps the global fetch, and inside that wrapper cancelling a
  // response body never settles: the request hangs with no error, no log line
  // and no timeout. It cost three debugging rounds to find as the cause of an
  // upload frozen at "Finishing…", and it is invisible to unit tests because
  // plain Node's fetch handles it fine. Read the body instead — even a body
  // you do not want, which is cheap for the range requests this came up in.
  {
    files: ["src/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "MemberExpression[property.name='cancel'][object.property.name='body']",
          message:
            "Do not cancel a fetch response body — under Next's patched fetch it never settles and the request hangs silently. Read it instead (e.g. await res.arrayBuffer()).",
        },
      ],
    },
  },
]);

export default eslintConfig;
