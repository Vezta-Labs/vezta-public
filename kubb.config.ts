import { defineConfig } from "@kubb/core"
import { pluginOas } from "@kubb/plugin-oas"
import { pluginTs } from "@kubb/plugin-ts"
import { pluginReactQuery } from "@kubb/plugin-react-query"
import { pluginZod } from "@kubb/plugin-zod"
import { pluginClient } from "@kubb/plugin-client"

export default defineConfig({
  root: ".",
  input: {
    // Default: committed `openapi.json` (paths must be `/api/v1/...` not doubled).
    //
    // Regen from a running Nest API (Swagger at `/docs` → `/docs-json`):
    //   cd vezta-fe && pnpm generate:api
    // (pulls http://localhost:3001/docs-json → openapi.json, then kubb.)
    // Other port/host: OPENAPI_URL=http://localhost:PORT/docs-json pnpm openapi:sync
    // kubb-from-URL-only is flaky ($ref); prefer sync file first.
    path: process.env.OPENAPI_PATH || "./openapi.json",
  },
  output: {
    path: "./lib/api/gen",
    clean: true,
    barrelType: "named",
    extension: {},
  },
  plugins: [
    // 1. Parse & validate OpenAPI spec
    pluginOas({
      validate: true,
    }),

    // 2. TypeScript interfaces from schemas
    pluginTs({
      output: { path: "models" },
      enumType: "asConst",
      dateType: "string",
    }),

    // 3. Zod schemas for runtime validation
    pluginZod({
      output: { path: "zod" },
      dateType: "string",
      inferred: true,
    }),

    // 4. Typed fetch client functions
    pluginClient({
      output: { path: "client" },
      client: "fetch",
      dataReturnType: "data",
    }),

    // 5. TanStack Query v5 hooks
    pluginReactQuery({
      output: { path: "hooks" },
      client: { importPath: "@kubb/plugin-client/clients/fetch" },
      group: { type: "tag" },
      suspense: {},
      paramsType: "inline",
      pathParamsType: "inline",
      // Note: cursor-based infinite queries will be wrapped manually in feature hooks
      // rather than generated, since Kubb's infinite generation uses offset-based pagination
    }),
  ],
})
