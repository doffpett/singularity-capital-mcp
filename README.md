# Singularity Capital AS MCP server

Public source snapshot for the official Model Context Protocol (MCP) server of **Singularity Capital AS**, the investment company in Bergen, Norway. The live service provides company information, the published portfolio and filtered investment search. It is free, read-only and requires no account, API key or OAuth flow.

- [MCP setup and tool reference](https://www.singularity.capital/docs/mcp)
- [API documentation, errors, caching and version policy](https://www.singularity.capital/docs)
- [Company and agent overview](https://www.singularity.capital/agents)
- [Published investment portfolio](https://www.singularity.capital/portfolio)
- [OpenAPI specification](https://www.singularity.capital/openapi.json)

## Connect and search

In an MCP-compatible client, add `https://www.singularity.capital/mcp` as a **Streamable HTTP** server and use the client's normal initialization flow. Requests use POST and return JSON through a stateless transport. Connect without credentials. Use MCP initialization to test the connection. For a browser-readable overview, see the [setup guide](https://www.singularity.capital/docs/mcp) or [server card](https://www.singularity.capital/mcp/server-card).

After initialization, call `tools/list` to discover the current schemas.

Implementation **1.2.0** adds the optional `language` and `sort` inputs. Check the live `tools/list` response before using them.

| Tool | Input | Result |
| --- | --- | --- |
| `get_company` | Optional `language`, either `en` (default) or `nb` (Norwegian Bokmål) | Public profile with the description, investment focus and location in the selected language. |
| `list_investments` | Optional `sort`, either `name` (default) or `category` | Complete published portfolio, total and source URL. Category sorting orders by category, then company name. |
| `search_investments` | Optional `query`, `category`, `status`, `limit`, `cursor` | Matching `items`, `total`, `limit`, `hasMore` and `nextCursor`. |

An empty argument object remains valid for `get_company` and `list_investments`. For Norwegian company information, call `get_company` with `{"language":"nb"}`. To group the full portfolio by category, call `list_investments` with `{"sort":"category"}`.

For example, ask the client to find a published investment by company name. This MCP request searches for Appfarm. Inspect the current results before reporting a match or portfolio count.

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "search_investments",
    "arguments": { "query": "Appfarm", "limit": 5 }
  }
}
```

Use the returned company name, description, category, status and official URL. Keep `query`, `category` and `status` unchanged when following `nextCursor`. Restart without a cursor if the server returns `CURSOR_STALE`. The page limit is 1–100, default 20. An unavailable source returns the error `PORTFOLIO_UNAVAILABLE`.

For direct HTTP clients, the same public search is available through REST.

```sh
curl --fail --silent --show-error \
  'https://www.singularity.capital/api/v1/investments?query=Appfarm&limit=5'
```

[Company JSON](https://www.singularity.capital/api/company), [portfolio JSON](https://www.singularity.capital/api/investments) and [Markdown MCP instructions](https://www.singularity.capital/docs/mcp.md) are also available. The REST endpoints are part of the live website. This repository contains the MCP source snapshot.

The matching HTTP options for release 1.2.0 are [company information in Norwegian Bokmål](https://www.singularity.capital/api/company?language=nb) at `GET /api/company?language=nb` and [the portfolio sorted by category](https://www.singularity.capital/api/investments?sort=category) at `GET /api/investments?sort=category`. Omitting these parameters selects English and company-name sorting respectively. The portfolio HTTP response remains an array.

## Scope and operation

The three tools are limited to reading the published information shown on the website. Browser WebMCP controls are available through a [separate interface](https://www.singularity.capital/docs#webmcp).

The live endpoint is operated at `www.singularity.capital`. Deployment is managed separately from changes to this snapshot repository. Consult the [API documentation](https://www.singularity.capital/docs) for current caching and error behavior. If a request fails, report the endpoint, method, HTTP status and public error code without credentials or private client logs.

## Source snapshot

This snapshot contains MCP implementation **1.2.0**. `SOURCE-MANIFEST.json` identifies its source revision and version.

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

`server.json` describes Registry release **1.1.1**, a metadata-only update adding `https://github.com/doffpett/singularity-capital-mcp` as the source repository. The live implementation is **1.2.0**. Registry metadata has its own version and publication lifecycle. Read the live MCP initialization response to verify the deployed implementation version. The [official Registry record](https://registry.modelcontextprotocol.io/v0.1/servers/capital.singularity.www%2Fpublic-information/versions/latest) shows the currently published metadata.

## Rights

No open-source license is granted in this snapshot. Dependency licenses remain their respective owners' licenses.
