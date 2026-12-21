"""
Fetch live AI-enriched US, UK & EU government grants and software tenders
using the TenderPulse Apify Store Actor and export them to CSV.

Actor page: https://apify.com/facile_jar/global-grants-gov-tenders-ai
"""

import csv
import os
import sys
import requests

APIFY_TOKEN = os.getenv("APIFY_TOKEN", "").strip()
if not APIFY_TOKEN:
    print("Set APIFY_TOKEN environment variable first (get one free at https://console.apify.com).")
    sys.exit(1)

ENDPOINT = (
    "https://api.apify.com/v2/acts/facile_jar~global-grants-gov-tenders-ai/"
    f"run-sync-get-dataset-items?token={APIFY_TOKEN}"
)

payload = {
    "techOnly": True,
    "enrichedOnly": True,
    "minScore": 7,
    "sort": "score_desc",
    "maxItems": 25,
}

resp = requests.post(ENDPOINT, json=payload, timeout=90)
resp.raise_for_status()
items = resp.json()

print(f"Fetched {len(items)} high-fit US/UK/EU software tenders & grants.")

out_file = "top_gov_tech_opportunities.csv"
fields = [
    "region",
    "countryCode",
    "opportunityType",
    "titleEn",
    "buyerName",
    "budgetUsdEst",
    "deadlineAt",
    "aiOpportunityScore",
    "aiSummaryEn",
    "sourceUrl",
]

with open(out_file, "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(items)

print(f"Saved clean report to {out_file}")
