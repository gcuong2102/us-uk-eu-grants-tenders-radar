import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const SITE_BASE = 'https://gcuong2102.github.io/us-uk-eu-grants-tenders-radar';
const API_BASE = 'https://tp-api.neveruploadpdf.com';
const TODAY = new Date().toISOString().slice(0, 10);

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stripHtml(str) {
  return String(str ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

async function safeJson(url, options = {}) {
  try {
    const r = await fetch(url, { ...options, signal: AbortSignal.timeout(18000) });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

async function fetchTp(paramsObj) {
  const p = new URLSearchParams({ limit: '10', sort: 'published_desc', ...paramsObj });
  const d = await safeJson(`${API_BASE}/v1/opportunities?${p.toString()}`);
  return Array.isArray(d?.items) ? d.items : [];
}

async function fetchLiveSam(q, naics = '') {
  const p = new URLSearchParams({
    random: '1', index: 'opp', page: '0', sort: '-modifiedDate', size: '12',
    mode: 'search', is_active: 'true', notice_type: 'o,k,p,r',
  });
  if (q) p.set('q', q);
  if (naics) p.set('naics', naics);
  const d = await safeJson(`https://sam.gov/api/prod/sgs/v1/search/?${p.toString()}`, {
    headers: { Accept: 'application/hal+json, */*', 'User-Agent': 'Mozilla/5.0' },
  });
  const hits = d?._embedded?.results || [];
  return hits.filter((h) => !h.isCanceled && h._id && h.title).slice(0, 10).map((h) => {
    const orgs = Array.isArray(h.organizationHierarchy)
      ? [...new Set(h.organizationHierarchy.map((o) => o?.name?.trim()).filter(Boolean))].slice(0, 2)
      : [];
    const desc = Array.isArray(h.descriptions)
      ? stripHtml(h.descriptions.map((x) => x?.content).filter(Boolean).join(' ')).slice(0, 260)
      : '';
    return {
      titleEn: stripHtml(h.title),
      buyerName: orgs.join(' — ') || 'US Federal Government',
      deadlineAt: h.responseDate || h.responseDateActual || null,
      budgetUsdEst: null,
      aiSummaryEn: desc,
      sourceUrl: `https://sam.gov/opp/${encodeURIComponent(h._id)}/view`,
      region: 'US',
      countryCode: 'US',
    };
  });
}

async function fetchLiveGrants(keyword) {
  const d = await safeJson('https://api.grants.gov/v1/api/search2', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ keyword, oppStatuses: 'posted|forecasted', rows: 10, startRecordNum: 0, sortBy: 'openDate|desc' }),
  });
  const hits = d?.data?.oppHits || [];
  return hits.slice(0, 10).map((h) => ({
    titleEn: stripHtml(h.title),
    buyerName: stripHtml(h.agency) || h.agencyCode || 'US Federal Agency',
    deadlineAt: h.closeDate || null,
    budgetUsdEst: null,
    aiSummaryEn: `Opportunity #${h.number || h.id} (${h.oppStatus || 'posted'})`,
    sourceUrl: `https://www.grants.gov/search-results-detail/${encodeURIComponent(h.id)}`,
    region: 'US',
    countryCode: 'US',
  }));
}

const PAGES = [
  {
    slug: 'sam-gov-construction-rfps.html',
    title: 'Open US Federal Construction & Infrastructure Contracts on SAM.gov (JSON / CSV)',
    h1: 'Open US Federal Construction & Infrastructure RFPs on SAM.gov',
    metaDesc: 'Daily-updated feed of active US federal construction, roofing, HVAC, civil engineering & facility modernization solicitations on SAM.gov (NAICS 236, 237, 238). Export full JSON/CSV at $0.50/1K without a SAM API key.',
    lead: 'Pre-rendered daily snapshot of active United States federal construction, facility upgrade, civil engineering, and design-build contract opportunities on SAM.gov across Army Corps of Engineers, VA, NAVFAC, GSA, and Air Force.',
    actorUrl: 'https://apify.com/facile_jar/sam-gov-tenders-ai-scraper',
    actorCta: 'Export All 3,300+ Construction RFPs on Apify ($0.50 / 1K)',
    curlActor: 'facile_jar~sam-gov-tenders-ai-scraper',
    curlPayload: '{"query":"construction","naics":"236220","noticeType":"o,k,p,r","techOnly":false,"maxItems":100}',
    loader: () => fetchLiveSam('construction'),
  },
  {
    slug: 'sam-gov-cybersecurity-it-contracts.html',
    title: 'Open US Federal Cybersecurity, Cloud & Software RFPs on SAM.gov (AI-Scored)',
    h1: 'Open US Federal & DoD Cybersecurity, Cloud & Software Contracts',
    metaDesc: 'Daily-updated feed of active US federal software development, cloud migration, AI & cybersecurity solicitations on SAM.gov (NAICS 541511, 541512, 541519, 518210) with 1-10 AI fit scores.',
    lead: 'Active federal IT modernization, zero-trust cybersecurity, SaaS, cloud engineering, and AI solicitations from DoD, DHS, VA, NIH, NASA, and civilian agencies—enriched with AI fit scores and Small Business flags.',
    actorUrl: 'https://apify.com/facile_jar/sam-gov-tenders-ai-scraper',
    actorCta: 'Export All Federal IT & Cyber RFPs ($0.50 / 1K)',
    curlActor: 'facile_jar~sam-gov-tenders-ai-scraper',
    curlPayload: '{"query":"cybersecurity","naics":"541511,541512,541519","techOnly":true,"maxItems":100}',
    loader: () => fetchTp({ region: 'US', source: 'us_sam_gov', tech_only: 'true' }),
  },
  {
    slug: 'sam-gov-small-business-set-aside.html',
    title: 'Open Small Business, 8(a), SDVOSB & WOSB Set-Aside Contracts on SAM.gov',
    h1: 'Small Business, 8(a), SDVOSB, HUBZone & WOSB Federal Contracts',
    metaDesc: 'Track active US federal Small Business set-aside solicitations, presolicitations & sources sought RFIs on SAM.gov without an entity API key. $0.50 per 1,000 records.',
    lead: 'Catch Small Business, 8(a), Service-Disabled Veteran-Owned (SDVOSB), Women-Owned (WOSB), and HUBZone federal solicitations and Sources Sought notices early before formal RFP close dates.',
    actorUrl: 'https://apify.com/facile_jar/sam-gov-tenders-ai-scraper',
    actorCta: 'Export Small Business Set-Aside Contracts ($0.50 / 1K)',
    curlActor: 'facile_jar~sam-gov-tenders-ai-scraper',
    curlPayload: '{"query":"","smeFriendlyOnly":true,"noticeType":"o,k,p,r","maxItems":100}',
    loader: async () => {
      const cached = await fetchTp({ region: 'US', source: 'us_sam_gov', sme_friendly: 'true' });
      return cached.length >= 5 ? cached : fetchLiveSam('small business');
    },
  },
  {
    slug: 'sbir-sttr-startup-grants.html',
    title: 'Open Non-Dilutive SBIR, STTR, NSF, DOE & NASA Startup Grants (Grants.gov API)',
    h1: 'Open Non-Dilutive Tech, R&D, SBIR/STTR & Federal Innovation Grants',
    metaDesc: 'Live US Grants.gov non-dilutive federal R&D grants for startups, small businesses, AI & deep-tech teams across NSF, NIH, DOE, DOD & NASA with USD award ceilings.',
    lead: 'Non-dilutive federal research and commercialization funding opportunities across NSF, NIH, Department of Energy, NASA, USDA, and DoD—enriched with USD award ceilings and eligibility summaries.',
    actorUrl: 'https://apify.com/facile_jar/us-grants-gov-ai-scraper',
    actorCta: 'Export Enriched Federal Startup Grants ($0.50 / 1K)',
    curlActor: 'facile_jar~us-grants-gov-ai-scraper',
    curlPayload: '{"query":"research","includeSynopsis":true,"smeFriendlyOnly":true,"maxItems":50}',
    loader: async () => {
      const cached = await fetchTp({ region: 'US', source: 'us_grants_gov', tech_only: 'true' });
      return cached.length >= 4 ? cached : fetchLiveGrants('technology');
    },
  },
  {
    slug: 'nonprofit-healthcare-education-grants.html',
    title: 'Open US Federal Grants for 501(c)(3) Nonprofits, Healthcare & Education (Grants.gov)',
    h1: 'Open US Federal Grants for Nonprofits, Healthcare & Universities',
    metaDesc: 'Daily-updated Grants.gov funding feed for 501(c)(3) nonprofits, hospitals, community health centers, K-12 & universities with full synopses and USD award ceilings at $0.50/1K.',
    lead: 'Open and forecasted federal funding announcements from HHS, HRSA, NIH, Department of Education, HUD, USDA, and DOJ for 501(c)(3) nonprofits, higher education, public health, and community programs.',
    actorUrl: 'https://apify.com/facile_jar/us-grants-gov-ai-scraper',
    actorCta: 'Export All 2,500+ Grants.gov Synopses ($0.50 / 1K)',
    curlActor: 'facile_jar~us-grants-gov-ai-scraper',
    curlPayload: '{"query":"healthcare","oppStatuses":"posted|forecasted","includeSynopsis":true,"maxItems":100}',
    loader: () => fetchLiveGrants('health'),
  },
  {
    slug: 'germany-public-tenders-english.html',
    title: 'German Public Procurement Tenders (EU TED DE / Vergabe) Translated to English',
    h1: 'Open German Public Procurement Tenders Translated to Plain English',
    metaDesc: 'Search live German public sector tenders (Bund, Länder & Kommunen on EU TED) automatically translated from German to English JSON with EUR/USD budgets. $0.50 per 1,000 records.',
    lead: 'Germany is Europe’s largest public procurement market, yet most notices are published only in German. Below is today’s live feed of open German public tenders translated automatically into plain English.',
    actorUrl: 'https://apify.com/facile_jar/eu-ted-tenders-ai-scraper',
    actorCta: 'Export German EU TED Tenders in English ($0.50 / 1K)',
    curlActor: 'facile_jar~eu-ted-tenders-ai-scraper',
    curlPayload: '{"country":"DE","lookbackDays":30,"techOnly":false,"maxItems":100}',
    loader: () => fetchTp({ region: 'EU', country: 'DE', enriched_only: 'true' }),
  },
  {
    slug: 'france-netherlands-tenders-english.html',
    title: 'French & Dutch EU TED Public Tenders (Marchés Publics / Aanbestedingen) in English',
    h1: 'Open French, Dutch & Benelux Public Tenders Translated to English',
    metaDesc: 'Extract live French (Marchés Publics), Dutch (TenderNed / EU TED) & Belgian public tenders translated to plain-English JSON with USD values at $0.50 per 1,000 notices.',
    lead: 'Cross-border public sector contracts from France, the Netherlands, and Belgium normalized from EU TED v3 into structured English JSON with estimated EUR/USD values and submission deadlines.',
    actorUrl: 'https://apify.com/facile_jar/eu-ted-tenders-ai-scraper',
    actorCta: 'Export French & Dutch Tenders on Apify ($0.50 / 1K)',
    curlActor: 'facile_jar~eu-ted-tenders-ai-scraper',
    curlPayload: '{"country":"FR","lookbackDays":30,"techOnly":false,"maxItems":100}',
    loader: async () => {
      const fr = await fetchTp({ region: 'EU', country: 'FR', enriched_only: 'true' });
      const nl = await fetchTp({ region: 'EU', country: 'NL', enriched_only: 'true' });
      return [...fr.slice(0, 6), ...nl.slice(0, 4)];
    },
  },
  {
    slug: 'uk-nhs-healthcare-tenders.html',
    title: 'Open UK NHS, Healthcare & Social Care Public Tenders (Contracts Finder & FTS)',
    h1: 'Open UK NHS Trusts & Healthcare Procurement Tenders (OCDS)',
    metaDesc: 'Daily feed of open UK NHS Integrated Care Board, hospital trust, clinical, medical & digital health tenders from Contracts Finder and Find a Tender (FTS) at $0.50/1K.',
    lead: 'Unified Open Contracting Data Standard (OCDS) feed combining below-threshold NHS Contracts Finder opportunities with high-value Find a Tender Service (FTS) healthcare procurements.',
    actorUrl: 'https://apify.com/facile_jar/uk-contracts-finder-fts-scraper',
    actorCta: 'Export All UK NHS & Public Tenders ($0.50 / 1K)',
    curlActor: 'facile_jar~uk-contracts-finder-fts-scraper',
    curlPayload: '{"query":"NHS","portal":"","techOnly":false,"maxItems":100}',
    loader: async () => {
      const nhs = await fetchTp({ region: 'UK', q: 'NHS' });
      return nhs.length >= 3 ? nhs : fetchTp({ region: 'UK' });
    },
  },
  {
    slug: 'uk-sme-council-tenders.html',
    title: 'Open UK SME-Friendly Local Council & Government Contracts (Contracts Finder API)',
    h1: 'Open UK SME-Suitable Local Council & Central Government Tenders',
    metaDesc: 'Search live UK Contracts Finder & Find a Tender opportunities explicitly flagged as SME-suitable across councils, housing associations & central departments. $0.50/1K.',
    lead: 'UK public sector contracts explicitly flagged with official OCDS SME suitability (`suitability.sme = true`), normalized with GBP and USD budget estimates and direct notice links.',
    actorUrl: 'https://apify.com/facile_jar/uk-contracts-finder-fts-scraper',
    actorCta: 'Export SME-Friendly UK Contracts ($0.50 / 1K)',
    curlActor: 'facile_jar~uk-contracts-finder-fts-scraper',
    curlPayload: '{"smeFriendlyOnly":true,"portal":"","techOnly":false,"maxItems":100}',
    loader: () => fetchTp({ region: 'UK', sme_friendly: 'true' }),
  },
  {
    slug: 'australia-austender-contracts.html',
    title: 'Open Australian Government AusTender Contracts & OCDS Procurement Feed ($0.50/1K)',
    h1: 'Australian Commonwealth Government AusTender Procurement Feed',
    metaDesc: 'Live Australian Government AusTender contracts and procurement opportunities via official api.tenders.gov.au OCDS feeds across Defence, ICT, Health & Infrastructure.',
    lead: 'Commonwealth of Australia public procurement and contract records normalized from official AusTender OCDS feeds (`api.tenders.gov.au`) with AUD and USD values across Defence, Services Australia, Home Affairs, and Health.',
    actorUrl: 'https://apify.com/facile_jar/global-grants-gov-tenders-ai',
    actorCta: 'Export Australian & Global Tenders ($0.50 / 1K)',
    curlActor: 'facile_jar~global-grants-gov-tenders-ai',
    curlPayload: '{"region":"AU","techOnly":false,"maxItems":100}',
    loader: () => fetchTp({ region: 'AU' }),
  },
];

function renderPage(cfg, items) {
  const canonical = `${SITE_BASE}/${cfg.slug}`;
  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: cfg.h1,
    description: cfg.metaDesc,
    url: canonical,
    dateModified: TODAY,
    numberOfItems: items.length,
    itemListElement: items.map((o, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: o.titleEn || o.title || 'Government Opportunity',
      url: o.sourceUrl || canonical,
    })),
  };

  const rowsHtml = items.length
    ? items.map((o) => {
        const title = esc(o.titleEn || o.title || 'Untitled Notice');
        const buyer = esc(o.buyerName || o.source || 'Public Sector Authority');
        const budget = o.budgetUsdEst ? `$${Number(o.budgetUsdEst).toLocaleString('en-US')}` : 'See Notice';
        const deadline = o.deadlineAt ? esc(String(o.deadlineAt).slice(0, 10)) : 'Open';
        const summary = o.aiSummaryEn ? `<div class="sum">${esc(o.aiSummaryEn)}</div>` : '';
        return `<div class="row">
          <div class="row-main">
            <a class="row-title" href="${esc(o.sourceUrl)}" target="_blank" rel="noopener">${title}</a>
            <div class="meta mono">${buyer} · Est. Value: ${budget} · Deadline: ${deadline}</div>
            ${summary}
          </div>
          <a class="btn-sm" href="${esc(cfg.actorUrl)}" target="_blank" rel="noopener">Export JSON</a>
        </div>`;
      }).join('\n')
    : '<div class="meta">Run the live Apify scraper above to query full real-time portal results.</div>';

  const relatedLinks = PAGES
    .filter((p) => p.slug !== cfg.slug)
    .slice(0, 6)
    .map((p) => `<a href="./${p.slug}">${esc(p.h1)}</a>`)
    .join('\n        ');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(cfg.title)}</title>
  <meta name="description" content="${esc(cfg.metaDesc)}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:title" content="${esc(cfg.title)}" />
  <meta property="og:description" content="${esc(cfg.metaDesc)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${canonical}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
  <script type="application/ld+json">${JSON.stringify(itemListLd)}</script>
  <style>
    body { margin:0; font-family:'Plus Jakarta Sans',-apple-system,sans-serif; background:#f6f8fa; color:#0f172a; line-height:1.6; font-size:15px; -webkit-font-smoothing:antialiased; }
    .mono { font-family:'JetBrains Mono',monospace; font-size:13px; font-variant-numeric:tabular-nums; }
    .wrap { max-width:1040px; margin:0 auto; padding:0 24px; }
    header { background:#fff; border-bottom:1px solid rgba(15,23,42,0.09); padding:16px 0; }
    .nav { display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap; }
    .nav a { color:#475569; text-decoration:none; font-size:14px; font-weight:500; }
    .nav a:hover { color:#0f172a; }
    .hero { padding:48px 0 28px; }
    .updated { display:inline-flex; align-items:center; gap:8px; font-size:13px; color:#475569; background:#fff; border:1px solid rgba(15,23,42,0.09); padding:4px 12px; border-radius:14px; margin-bottom:16px; }
    .dot { width:8px; height:8px; border-radius:4px; background:#047857; }
    h1 { margin:0 0 12px; font-size:clamp(26px,3.6vw,38px); font-weight:600; letter-spacing:-0.02em; line-height:1.18; }
    .lead { margin:0 0 24px; color:#475569; font-size:16.5px; max-width:760px; }
    .cta { display:flex; gap:12px; flex-wrap:wrap; }
    .btn { display:inline-flex; align-items:center; height:40px; padding:0 16px; border-radius:8px; font-size:14px; font-weight:500; text-decoration:none; }
    .btn-primary { background:#0f172a; color:#fff; }
    .btn-secondary { background:#fff; color:#0f172a; border:1px solid rgba(15,23,42,0.18); }
    .card { background:#fff; border:1px solid rgba(15,23,42,0.09); border-radius:14px; padding:24px; margin-bottom:24px; }
    .card h2 { margin:0 0 12px; font-size:18px; font-weight:600; }
    .row { padding:16px 0; border-top:1px solid rgba(15,23,42,0.09); display:flex; justify-content:space-between; align-items:flex-start; gap:16px; flex-wrap:wrap; }
    .row-main { max-width:780px; }
    .row-title { font-weight:600; color:#0f172a; text-decoration:none; display:block; margin-bottom:4px; }
    .row-title:hover { color:#0284c7; }
    .meta { font-size:13px; color:#64748b; }
    .sum { font-size:14px; color:#475569; margin-top:4px; }
    .btn-sm { display:inline-flex; align-items:center; height:32px; padding:0 12px; border-radius:6px; font-size:13px; font-weight:500; color:#0f172a; background:#f1f5f9; text-decoration:none; border:1px solid rgba(15,23,42,0.12); }
    pre { background:#0f172a; color:#e2e8f0; padding:16px; border-radius:10px; overflow-x:auto; font-size:13px; margin:0; }
    .links-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); gap:12px; }
    .links-grid a { color:#0284c7; text-decoration:none; font-size:14px; }
    .links-grid a:hover { text-decoration:underline; }
    footer { padding:32px 0 48px; color:#64748b; font-size:13px; border-top:1px solid rgba(15,23,42,0.09); margin-top:36px; }
  </style>
</head>
<body>
  <header>
    <div class="wrap nav">
      <a href="./" style="color:#0f172a;font-weight:600">TenderPulse Open Procurement Radar</a>
      <div style="display:flex;gap:16px;flex-wrap:wrap">
        <a href="./sam-gov-api.html">SAM.gov API</a>
        <a href="./grants-gov-api.html">Grants.gov API</a>
        <a href="./eu-ted-english-api.html">EU TED English</a>
        <a href="./uk-contracts-finder-api.html">UK OCDS</a>
        <a href="./mcp-government-tenders.html">MCP Server</a>
      </div>
    </div>
  </header>
  <main class="wrap">
    <section class="hero">
      <div class="updated mono"><span class="dot"></span>Snapshot updated ${TODAY} · $0.50 / 1,000 records · $0 start fee</div>
      <h1>${esc(cfg.h1)}</h1>
      <p class="lead">${esc(cfg.lead)}</p>
      <div class="cta">
        <a class="btn btn-primary" href="${esc(cfg.actorUrl)}">${esc(cfg.actorCta)}</a>
        <a class="btn btn-secondary" href="./mcp-government-tenders.html">Connect Claude / Cursor MCP</a>
      </div>
    </section>

    <section class="card">
      <h2>Live Open Opportunities (${TODAY})</h2>
      ${rowsHtml}
    </section>

    <section class="card">
      <h2>Automate Full Dataset Extraction via HTTP, Python or n8n</h2>
      <pre class="mono">curl -X POST "https://api.apify.com/v2/acts/${esc(cfg.curlActor)}/run-sync-get-dataset-items?token=YOUR_APIFY_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '${cfg.curlPayload}'</pre>
    </section>

    <section class="card">
      <h2>Explore More Daily Government Procurement Feeds</h2>
      <div class="links-grid">
        ${relatedLinks}
      </div>
    </section>
  </main>
  <footer class="wrap">
    <a href="./" style="color:#475569">Global Radar Home</a> ·
    <a href="https://glama.ai/mcp/connectors/io.github.gcuong2102/government-grants-tenders-mcp" style="color:#475569">Glama Grade-A MCP Connector</a> ·
    <a href="https://github.com/gcuong2102/us-uk-eu-grants-tenders-radar" style="color:#475569">GitHub &amp; n8n Workflow</a>
  </footer>
</body>
</html>
`;
}

const LLMS_TXT = `# TenderPulse — Global Government Tenders & Federal Grants Radar

> Unified JSON API, Apify Store Scrapers ($0.50 / 1,000 records, $0 start fee, no portal API key required), and Official Model Context Protocol (MCP) Server covering 60,000+ active opportunities across US SAM.gov, US Grants.gov, European Union TED (27 countries translated to English), UK Contracts Finder, UK Find a Tender (FTS), and Australia AusTender.

## Official Remote & Local MCP Server (Rated Grade A on Glama)

- Official MCP Registry ID: \`io.github.gcuong2102/government-grants-tenders-mcp\`
- Streamable-HTTP Remote MCP Endpoint: \`https://tp-api.neveruploadpdf.com/v1/mcp\`
- Local stdio npx Command: \`npx -y github:gcuong2102/us-uk-eu-grants-tenders-radar\`
- Glama Connector Inspection: https://glama.ai/mcp/connectors/io.github.gcuong2102/government-grants-tenders-mcp

## Bulk Extraction Apify Actors ($0.50 / 1,000 Records · $0 Start Fee · All Industries)

- [SAM.gov Federal Contracts & RFPs Scraper (All 45,000+ Contracts, Any NAICS)](https://apify.com/facile_jar/sam-gov-tenders-ai-scraper)
- [Grants.gov Federal Grants & Full Synopsis Scraper (Award Ceilings, ALNs, Eligibility)](https://apify.com/facile_jar/us-grants-gov-ai-scraper)
- [EU TED Tenders Scraper — All 27 Countries, All CPVs + AI English Translation](https://apify.com/facile_jar/eu-ted-tenders-ai-scraper)
- [UK Contracts Finder & Find a Tender (FTS) Unified OCDS Scraper](https://apify.com/facile_jar/uk-contracts-finder-fts-scraper)
- [All-in-One Global Tenders & Grants Scraper (US + EU + UK + AU)](https://apify.com/facile_jar/global-grants-gov-tenders-ai)

## Public Endpoints & Feeds

- Public Search Preview JSON: \`https://tp-api.neveruploadpdf.com/v1/opportunities?limit=10\`
- Live Market Statistics JSON: \`https://tp-api.neveruploadpdf.com/v1/stats\`
- Live RSS 2.0 XML Feed: \`https://tp-api.neveruploadpdf.com/v1/feed.xml\`
- Importable n8n Slack Radar Workflow: \`https://tp-api.neveruploadpdf.com/v1/templates/n8n-tender-radar.json\`
- Interactive Portal & Daily Feeds: ${SITE_BASE}/
`;

async function main() {
  for (const cfg of PAGES) {
    const items = await cfg.loader();
    const html = renderPage(cfg, items);
    await fs.writeFile(path.join(DOCS, cfg.slug), html, 'utf8');
    console.log(`Generated ${cfg.slug} (${items.length} live items)`);
  }

  await fs.writeFile(path.join(DOCS, 'llms.txt'), LLMS_TXT, 'utf8');

  const allUrls = [
    `${SITE_BASE}/`,
    `${SITE_BASE}/sam-gov-api.html`,
    `${SITE_BASE}/grants-gov-api.html`,
    `${SITE_BASE}/eu-ted-english-api.html`,
    `${SITE_BASE}/uk-contracts-finder-api.html`,
    `${SITE_BASE}/mcp-government-tenders.html`,
    ...PAGES.map((p) => `${SITE_BASE}/${p.slug}`),
    `${SITE_BASE}/llms.txt`,
  ];

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    allUrls.map((u, idx) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>${idx === 0 ? '1.0' : '0.9'}</priority>\n  </url>`).join('\n') +
    `\n</urlset>\n`;

  await fs.writeFile(path.join(DOCS, 'sitemap.xml'), sitemapXml, 'utf8');
  console.log(`Updated sitemap.xml (${allUrls.length} URLs) & llms.txt`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
