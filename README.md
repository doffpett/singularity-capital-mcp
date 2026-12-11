# Singularity Capital public MCP source

Source snapshot for the public Streamable HTTP MCP server at <https://www.singularity.capital/mcp>, version **1.1.0**. Its three read-only tools provide company information, the published portfolio, and filtered portfolio search with cursor pagination.

The TypeScript implementation and discovery routes are copied without changes from the website source revision identified in `SOURCE-MANIFEST.json`. The manifest records SHA-256 checksums for every copied file. The source snapshot includes the complete local import closure of the MCP endpoint; no Git history is included.

## Files

- `app/mcp/route.ts`: stateless HTTP transport, origin policy, request-size limit and JSON-RPC errors.
- `lib/mcp.ts`: server identity, strict input/output schemas and the three tools.
- `lib/investments.ts`: validation and retrieval of the public Sanity portfolio.
- `lib/investment-search.ts`: search, filters, stable ordering and opaque cursors.
- `lib/sanity.ts`: public Sanity project configuration and investment types.
- `lib/site.ts`: public company identity and contact details.
- `app/mcp/server-card/route.ts` and `app/.well-known/mcp/route.ts`: discovery responses.
- `server.json`: MCP Registry metadata with the public source repository URL.

The Sanity project ID and dataset identify the public published portfolio. Reads require no token. Public company contact details are included because the `get_company` tool returns them. Credentials, signing keys, CMS administration, private holdings/accounting features, website UI and deployment configuration are outside this snapshot.

## Dependencies and checking

This is a source snapshot for review and integration into a Next.js App Router project; it does not include the website shell or a standalone deployment entry point. `package.json` contains the relevant dependency ranges from the source project: Next.js 16.1.6, MCP SDK 1.32.2, Sanity client ^7.17.0 and Zod ^3.24.1, plus React and TypeScript dependencies. No new package is published by this repository.

To install the declared dependencies and check the source:

```sh
npm install
npm run typecheck
```

The original `@/*` imports are preserved and configured in `tsconfig.json`. Portfolio fetches use Next.js's public data cache options. The routes continue to advertise the production endpoint and its origin policy. For a different deployment, review the server identity, allowed origins, company data and public data source together.

## Registry metadata

`server.json` describes Registry release **1.1.1**, a metadata-only update adding `https://github.com/doffpett/singularity-capital-mcp` as the source repository. The MCP implementation and live server handshake remain **1.1.0**; no server behavior or source has changed. The [official Registry record](https://registry.modelcontextprotocol.io/v0.1/servers/capital.singularity.www%2Fpublic-information/versions/latest) shows the currently published metadata.

## Rights

No open-source license is granted in this snapshot. Dependency licenses remain their respective owners' licenses.
