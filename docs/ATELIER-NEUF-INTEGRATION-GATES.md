# Atelier Neuf supplier bank — integration gate

- Source: 289 uploaded product variants; 284 source-available, 5 source-unavailable.
- Supplier price and rights are confidential. Do not commit the import JSON/CSV to this public repository or expose it in client JS.
- OCCIVO Supabase project ref: vtpaxzptyyggapnlkoma. It was not accessible from the connected Supabase account during this attempt. No live import occurred.
- Public catalogue must contain only approved, rights-cleared, in-stock products with a recently verified positive AED supplier price.
- OCCIVO price = supplier AED price × 1.30, rounded to two decimals. Never send supplier price to the browser.
- Implement a server-only Netlify API to query the private table; apply filters server-side and validate selected product IDs when creating enquiries.
- Preserve the existing human approval and no-checkout pilot model.
- Before deployment: connect the correct Supabase project, run migration, import 289 records, verify count and RLS, approve eligible items, test public API for price leakage, confirm product enquiry persistence, and verify Netlify production.
