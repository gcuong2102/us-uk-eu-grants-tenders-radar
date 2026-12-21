/**
 * Query live US, UK & EU Government Grants & IT Tenders via RapidAPI Hub.
 * Subscribe (Free Tier available):
 * https://rapidapi.com/GiaC%C6%B0%E1%BB%9Dng%C4%90%C3%A0m/api/global-government-grants-it-tenders-api
 */

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY || '';
if (!RAPIDAPI_KEY) {
  console.error('Set RAPIDAPI_KEY environment variable first.');
  process.exit(1);
}

const params = new URLSearchParams({
  tech_only: 'true',
  enriched_only: 'true',
  min_score: '7',
  sort: 'score_desc',
  limit: '10',
});

const url = `https://global-government-grants-it-tenders-api.p.rapidapi.com/v1/opportunities?${params}`;

const resp = await fetch(url, {
  headers: {
    'x-rapidapi-key': RAPIDAPI_KEY,
    'x-rapidapi-host': 'global-government-grants-it-tenders-api.p.rapidapi.com',
  },
});

if (!resp.ok) {
  throw new Error(`HTTP ${resp.status}: ${await resp.text()}`);
}

const data = await resp.json();
console.log(`Total matching opportunities: ${data.totalCount}`);
for (const opp of data.items || []) {
  console.log(
    `[${opp.region} · ${opp.countryCode}] (${opp.aiOpportunityScore}/10 | $${opp.budgetUsdEst ?? 'TBD'}) ${opp.titleEn || opp.title}`
  );
  console.log(`  -> ${opp.sourceUrl}`);
}
