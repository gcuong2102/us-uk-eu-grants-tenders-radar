#!/usr/bin/env node
/**
 * Zero-dependency stdio Model Context Protocol (MCP) Server for Global Government Tenders & Federal Grants.
 * - Free instant preview mode (no token required): queries https://tp-api.neveruploadpdf.com
 * - Full 60,000+ all-industry bulk mode (when APIFY_TOKEN is set): bridges directly to facile_jar Apify Actors ($0.50/1K, $0 start)
 */
import readline from 'node:readline';

const API_BASE = (process.env.TENDERPULSE_API_URL || 'https://tp-api.neveruploadpdf.com').replace(/\/+$/, '');
const APIFY_TOKEN = (process.env.APIFY_TOKEN || '').trim();

const TOOLS = [
  {
    name: 'search_grants_and_tenders',
    description: 'Search live government contracts, RFPs, and federal grants across US SAM.gov, US Grants.gov, EU TED (27 countries in English), UK Contracts Finder/FTS, and Australia AusTender.',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string', description: 'Keyword across any industry (e.g. construction, medical, cybersecurity, NHS, cloud, solar)' },
        region: { type: 'string', description: 'Optional region filter: US, EU, UK, or AU' },
        source: { type: 'string', description: 'Optional portal: us_sam_gov, us_grants_gov, eu_ted, uk_contracts_finder, uk_find_a_tender, au_austender' },
        type: { type: 'string', description: 'Optional opportunity type: tender or grant' },
        tech_only: { type: 'boolean', description: 'Set true for IT/Software/AI only; false (default) for all industries' },
        min_budget_usd: { type: 'number', description: 'Optional minimum estimated value in USD' },
        limit: { type: 'integer', description: 'Max items to return (1-100; free preview returns up to 10 unless APIFY_TOKEN is configured)' },
      },
    },
  },
  {
    name: 'get_opportunity_details',
    description: 'Fetch full solicitation description, plain-English AI summary, eligibility criteria, required skills, and official government link by TenderPulse opportunity ID.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'integer', description: 'Numeric TenderPulse opportunity ID' },
      },
      required: ['id'],
    },
  },
  {
    name: 'get_market_stats',
    description: 'Get live counts of open US, EU, UK, and Australian government tenders and grants across all 6 official portals.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

function chooseApifyActor(args) {
  const src = String(args?.source || '').toLowerCase();
  const reg = String(args?.region || '').toUpperCase();
  const typ = String(args?.type || '').toLowerCase();
  if (src === 'us_sam_gov' || (reg === 'US' && typ === 'tender')) return 'facile_jar~sam-gov-tenders-ai-scraper';
  if (src === 'us_grants_gov' || (reg === 'US' && typ === 'grant')) return 'facile_jar~us-grants-gov-ai-scraper';
  if (src === 'eu_ted' || reg === 'EU') return 'facile_jar~eu-ted-tenders-ai-scraper';
  if (src.startsWith('uk_') || reg === 'UK') return 'facile_jar~uk-contracts-finder-fts-scraper';
  return 'facile_jar~global-grants-gov-tenders-ai';
}

async function handleToolCall(name, args = {}) {
  if (name === 'get_market_stats') {
    const r = await fetch(`${API_BASE}/v1/stats`, { signal: AbortSignal.timeout(15000) });
    return await r.json();
  }

  if (name === 'get_opportunity_details') {
    const r = await fetch(`${API_BASE}/v1/opportunities/${encodeURIComponent(args.id)}`, { signal: AbortSignal.timeout(15000) });
    return await r.json();
  }

  if (name === 'search_grants_and_tenders') {
    const limit = Math.min(Math.max(Number(args.limit || 10), 1), 100);

    // Full all-industry 60,000+ live mode when APIFY_TOKEN is provided
    if (APIFY_TOKEN && (limit > 10 || args.tech_only === false || args.q)) {
      const actor = chooseApifyActor(args);
      const url = `https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?token=${encodeURIComponent(APIFY_TOKEN)}`;
      const body = {
        query: args.q || '',
        region: args.region || '',
        opportunityType: args.type || '',
        techOnly: args.tech_only === true,
        minBudgetUsd: args.min_budget_usd || undefined,
        maxItems: limit,
      };
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(55000),
      });
      if (resp.ok) {
        const items = await resp.json();
        return { mode: 'apify_full_live', actor, count: items.length, items };
      }
    }

    // Free instant preview mode
    const params = new URLSearchParams({ limit: String(Math.min(limit, 10)), sort: 'published_desc' });
    if (args.q) params.set('q', String(args.q));
    if (args.region) params.set('region', String(args.region));
    if (args.source) params.set('source', String(args.source));
    if (args.type) params.set('type', String(args.type));
    if (args.tech_only === true) params.set('tech_only', 'true');
    if (args.min_budget_usd) params.set('min_budget_usd', String(args.min_budget_usd));

    const r = await fetch(`${API_BASE}/v1/opportunities?${params.toString()}`, { signal: AbortSignal.timeout(15000) });
    const data = await r.json();
    return {
      ...data,
      fullLiveAllIndustrySearch: {
        note: 'Free preview returns up to 10 cached matches. Set APIFY_TOKEN in MCP env or run the $0.50/1K ($0 start) Apify Actors below to extract up to 1,000 live contracts across all 60,000+ all-industry notices:',
        samGovContracts: 'https://apify.com/facile_jar/sam-gov-tenders-ai-scraper',
        grantsGovFunding: 'https://apify.com/facile_jar/us-grants-gov-ai-scraper',
        euTedEnglish: 'https://apify.com/facile_jar/eu-ted-tenders-ai-scraper',
        ukContractsFinderFts: 'https://apify.com/facile_jar/uk-contracts-finder-fts-scraper',
        allPortalsUnified: 'https://apify.com/facile_jar/global-grants-gov-tenders-ai',
      },
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }

  const { id, method, params } = req;
  if (method === 'notifications/initialized' || id === undefined) {
    return;
  }

  try {
    if (method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'government-grants-tenders-mcp', version: '1.3.3' },
        },
      });
    } else if (method === 'ping') {
      send({ jsonrpc: '2.0', id, result: {} });
    } else if (method === 'tools/list') {
      send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    } else if (method === 'tools/call') {
      const data = await handleToolCall(params?.name, params?.arguments);
      send({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
        },
      });
    } else {
      send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method '${method}' not found` } });
    }
  } catch (err) {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        isError: true,
        content: [{ type: 'text', text: `Error: ${err.message}` }],
      },
    });
  }
});
