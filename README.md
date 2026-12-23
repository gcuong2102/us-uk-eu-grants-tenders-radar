<p align="left">
  <img src="./assets/logo.png" alt="TenderPulse Radar Icon" width="72" height="72" />
</p>

# US, UK & EU Government Grants & IT Tenders Radar (n8n · Apify · RapidAPI · MCP)

[![Apify Store](https://img.shields.io/badge/Apify%20Store-Pay--Per--Event-00C853?style=flat-square)](https://apify.com/facile_jar/global-grants-gov-tenders-ai)
[![RapidAPI Hub](https://img.shields.io/badge/RapidAPI-Free%20Tier%20Available-0055DA?style=flat-square)](https://rapidapi.com/GiaC%C6%B0%E1%BB%9Dng%C4%90%C3%A0m/api/global-government-grants-it-tenders-api)
[![RSS Feed](https://img.shields.io/badge/Live%20RSS-XML%20Feed-FF6F00?style=flat-square)](https://tp-api.neveruploadpdf.com/v1/feed.xml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](./LICENSE)

Ready-to-use **n8n workflow templates**, **Python & Node.js scripts**, and **Claude / Cursor MCP configuration** to monitor live **US Grants.gov**, **UK Contracts Finder (OCDS)**, **UK Find a Tender (FTS)**, and **EU TED (Tenders Electronic Daily)** software, AI, cloud, cybersecurity, and R&D opportunities—automatically translated into plain English and scored `1–10` for B2B & SME fit.

---

## What Problem Does This Solve?

Software agencies, GovTech sales teams, indie startups hunting **non-dilutive grants**, and **n8n / Make automation builders** usually waste hours checking 4 incompatible portals:

| Market | Official Government Source | Pain Point Solved |
| :--- | :--- | :--- |
| **United States** | `Grants.gov` (Federal Funding) | Long HTML synopses & agency jargon summarized into 2–3 crisp English sentences + USD ceiling |
| **United Kingdom** | `Contracts Finder` (OCDS) | Filtered specifically for Software/IT/AI CPVs (`72*`, `48*`, `73*`) + `smeFriendly` flag |
| **United Kingdom** | `Find a Tender` (High-Value FTS) | £100k–£5M+ public digital transformation tenders normalized to USD |
| **European Union** | `EU TED v3` (27 EU Countries) | **German, French, Spanish, Dutch, Polish & Nordic tenders automatically translated to English JSON!** |

---

## Quick Start Options

### Option 1: No-Code / n8n / Excel / CSV (Apify Store — `$2.00 / 1,000` records, Store Discounts up to 30%)
Run directly or schedule daily on Apify Store (zero proxy cost, sub-2s execution, `$0` start fee on niche scrapers):
- **US Federal Contracts (SAM.gov):** [SAM.gov Federal Contracts & RFPs Scraper (AI-Scored)](https://apify.com/facile_jar/sam-gov-tenders-ai-scraper)
- **US Federal Grants (Grants.gov):** [Grants.gov Federal Grants Scraper (AI-Scored)](https://apify.com/facile_jar/us-grants-gov-ai-scraper)
- **Europe (27 EU Countries — EU TED):** [EU TED Tenders Scraper — AI English Translation](https://apify.com/facile_jar/eu-ted-tenders-ai-scraper)
- **United Kingdom (OCDS):** [UK Contracts Finder & Find a Tender Scraper (AI-Scored)](https://apify.com/facile_jar/uk-contracts-finder-fts-scraper)
- **All-in-One (US + UK + EU):** [Grants.gov, EU TED & UK Tenders Scraper (AI-Translated)](https://apify.com/facile_jar/global-grants-gov-tenders-ai)

### Option 2: Direct REST API (RapidAPI Hub — Free Tier + Pro `$19/mo`)
Subscribe to the unified REST endpoint with full-text search, region, budget, and AI score filters:
- **RapidAPI Hub:** [Global Government Grants & IT Tenders API](https://rapidapi.com/GiaC%C6%B0%E1%BB%9Dng%C4%90%C3%A0m/api/global-government-grants-it-tenders-api)

### Option 3: 1-Click n8n Daily Slack/Discord Radar
Import [`workflows/n8n-daily-grants-tenders-slack-radar.json`](./workflows/n8n-daily-grants-tenders-slack-radar.json) into **n8n**, set `APIFY_TOKEN` + `SLACK_WEBHOOK_URL`, and receive high-scoring US/UK/EU IT RFPs every morning at 08:00.

### Option 4: Live Public RSS Feed (Buffer / Make / IFTTT / Feedly)
```text
https://tp-api.neveruploadpdf.com/v1/feed.xml
```

---

## Example Normalized JSON Output

```json
{
  "id": 1128,
  "source": "uk_find_a_tender",
  "opportunityType": "tender",
  "countryCode": "GB",
  "region": "UK",
  "titleEn": "Microsoft Fabric Implementation and Data Platform Transition Support",
  "buyerName": "UK Public Sector Authority",
  "status": "open",
  "deadlineAt": "2027-01-29T12:00:00Z",
  "budgetUsdEst": 2283460,
  "currency": "GBP",
  "isTechRelevant": true,
  "aiEnriched": true,
  "aiSummaryEn": "The buyer seeks an implementation partner to migrate analytics workloads to Microsoft Fabric and deliver ongoing data platform transition support.",
  "aiEligibilitySummary": "Open to qualified cloud data engineering and IT consulting suppliers.",
  "aiRequiredSkills": ["Microsoft Fabric", "Azure", "Data Engineering", "Cloud Migration"],
  "aiOpportunityScore": 9,
  "aiRemoteFriendly": true,
  "aiRedFlags": [],
  "sourceUrl": "https://www.find-tender.service.gov.uk/Notice/..."
}
```

---

## Code Examples

### 1. Python (Apify Actor Sync Run)
See [`examples/python_apify_example.py`](./examples/python_apify_example.py):
```bash
pip install requests
export APIFY_TOKEN="your_apify_token"
python examples/python_apify_example.py
```

### 2. Node.js (RapidAPI REST Endpoint)
See [`examples/node_rapidapi_example.mjs`](./examples/node_rapidapi_example.mjs):
```bash
export RAPIDAPI_KEY="your_rapidapi_key"
node examples/node_rapidapi_example.mjs
```

### 3. AI Agent / MCP JSON-RPC Example (`curl`)
Query open EU/UK/US software tenders directly from Claude, Cursor, or custom AI agents:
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
        "region": "EU",
        "tech_only": true,
        "limit": 5
      }
    }
  }'
```

---

## Repository Structure

```text
├── assets/
│   └── logo.png                                        # Brand icon
├── workflows/
│   └── n8n-daily-grants-tenders-slack-radar.json       # Ready-to-import n8n workflow
├── examples/
│   ├── python_apify_example.py                         # Fetch & export to CSV via Apify
│   ├── node_rapidapi_example.mjs                       # Query RapidAPI REST API
│   └── mcp-client-config.json                          # MCP JSON-RPC reference
└── LICENSE
```

## License
MIT License — free to use, modify, and integrate into your agency, startup, or n8n automation stack.
