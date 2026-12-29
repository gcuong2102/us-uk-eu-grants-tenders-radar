<p align="left">
  <img src="./assets/logo.png" alt="TenderPulse Radar Icon" width="72" height="72" />
</p>

# SAM.gov, Grants.gov, EU TED, UK & AusTender Procurement Radar (n8n · Apify `$0.50/1K` · MCP)

[![Live Search Portal](https://img.shields.io/badge/Live%20Search-Preview%20Portal-0284C7?style=flat-square)](https://gcuong2102.github.io/us-uk-eu-grants-tenders-radar/)
[![Apify Store](https://img.shields.io/badge/Apify%20Store-%240.50%20%2F%201K%20%C2%B7%20%240%20Start-047857?style=flat-square)](https://apify.com/facile_jar)
[![Government Tenders & Federal Grants Radar MCP connector](https://glama.ai/mcp/connectors/io.github.gcuong2102/government-grants-tenders-mcp/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.gcuong2102/government-grants-tenders-mcp)
[![gcuong2102/us-uk-eu-grants-tenders-radar MCP server](https://glama.ai/mcp/servers/gcuong2102/us-uk-eu-grants-tenders-radar/badges/score.svg)](https://glama.ai/mcp/servers/gcuong2102/us-uk-eu-grants-tenders-radar)
[![RSS Feed](https://img.shields.io/badge/Live%20RSS-XML%20Feed-D97706?style=flat-square)](https://tp-api.neveruploadpdf.com/v1/feed.xml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](./LICENSE)

Open-source **n8n workflow templates**, **Python & Node.js examples**, **live interactive search preview**, and **remote HTTP MCP server** for extracting government contracts, RFPs, and non-dilutive federal grants across **6 official public-sector portals and ALL industries** (Construction, Healthcare, Defense, Energy, Facilities, Nonprofits, Universities, Consulting, and IT/Software):

| Region | Official Government Portal | Coverage & Enrichment | Dedicated Apify Actor (`$0.50 / 1K`, `$0` Start) |
| :--- | :--- | :--- | :--- |
| **United States** | `SAM.gov` | All 45,000+ active solicitations, presolicitations & sources sought across **any NAICS code** (no SAM API key needed) | [sam-gov-tenders-ai-scraper](https://apify.com/facile_jar/sam-gov-tenders-ai-scraper) |
| **United States** | `Grants.gov` | All 2,500+ open & forecasted grants across all agencies with **full synopses, USD award ceilings, ALNs & eligibility** | [us-grants-gov-ai-scraper](https://apify.com/facile_jar/us-grants-gov-ai-scraper) |
| **European Union** | `EU TED v3` | All 27 EU countries + EEA across **all CPV sectors**, plus **2,100+ German/French/Dutch/Spanish/Polish tenders pre-translated to English** | [eu-ted-tenders-ai-scraper](https://apify.com/facile_jar/eu-ted-tenders-ai-scraper) |
| **United Kingdom** | `Contracts Finder` + `Find a Tender` | Both official UK OCDS portals unified (`£12k` SME council tenders to `£10M+` NHS & MoD procurements) | [uk-contracts-finder-fts-scraper](https://apify.com/facile_jar/uk-contracts-finder-fts-scraper) |
| **Global (US+EU+UK+AU)** | All 6 Portals + `AusTender` | Single normalized USD JSON/CSV feed across US, EU, UK & Australian Commonwealth procurement | [global-grants-gov-tenders-ai](https://apify.com/facile_jar/global-grants-gov-tenders-ai) |

---

## Live Interactive Search & Portal Guides (No Signup)

- **Global Multi-Portal Search:** https://gcuong2102.github.io/us-uk-eu-grants-tenders-radar/
- **SAM.gov API Without Entity Key:** https://gcuong2102.github.io/us-uk-eu-grants-tenders-radar/sam-gov-api.html
- **Grants.gov Full Synopsis Scraper:** https://gcuong2102.github.io/us-uk-eu-grants-tenders-radar/grants-gov-api.html
- **EU TED v3 English Translation API:** https://gcuong2102.github.io/us-uk-eu-grants-tenders-radar/eu-ted-english-api.html
- **UK Contracts Finder & FTS OCDS API:** https://gcuong2102.github.io/us-uk-eu-grants-tenders-radar/uk-contracts-finder-api.html
- **Claude & Cursor Remote HTTP MCP Guide:** https://gcuong2102.github.io/us-uk-eu-grants-tenders-radar/mcp-government-tenders.html

---

## Connect Claude Desktop, Cursor or Windsurf via MCP (Remote HTTP or Local `npx`)

### Option A: Zero-Install Remote Streamable-HTTP MCP

```json
{
  "mcpServers": {
    "government-grants-tenders": {
      "url": "https://tp-api.neveruploadpdf.com/v1/mcp"
    }
  }
}
```

### Option B: Local `npx` stdio MCP (Supports Optional `APIFY_TOKEN` for Full 60,000+ Live Exports)

```json
{
  "mcpServers": {
    "government-grants-tenders": {
      "command": "npx",
      "args": ["-y", "github:gcuong2102/us-uk-eu-grants-tenders-radar"],
      "env": {
        "APIFY_TOKEN": "optional_apify_token_for_full_60k_all_industry_results"
      }
    }
  }
}
```

### Inspect & Test Online on Glama MCP Directory

You can browse the verified tool schemas, check the independent **Grade A** Tool Definition Quality Score, and test this server online before installing:
- **Glama Remote MCP Connector (Grade A):** https://glama.ai/mcp/connectors/io.github.gcuong2102/government-grants-tenders-mcp
- **Glama Local MCP Server Listing:** https://glama.ai/mcp/servers/gcuong2102/us-uk-eu-grants-tenders-radar
- **Online MCP Inspector:** https://glama.ai/mcp/inspector

Or test via `curl`:
```bash
curl -X POST https://tp-api.neveruploadpdf.com/v1/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "search_grants_and_tenders",
      "arguments": {
        "region": "US",
        "limit": 5
      }
    }
  }'
```

---

## 1-Click n8n Daily Slack / Discord Bid Radar

Import [`workflows/n8n-daily-grants-tenders-slack-radar.json`](./workflows/n8n-daily-grants-tenders-slack-radar.json) into **n8n**, set `APIFY_TOKEN` + `SLACK_WEBHOOK_URL`, and receive matching US, UK, EU & Australian RFPs every morning at 08:00.

## License

MIT License — free to use, modify, and embed in your GovCon bid-capture, grant-consulting, or AI agent workflows.
