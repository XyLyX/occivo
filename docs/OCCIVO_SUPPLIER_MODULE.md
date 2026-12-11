# OCCIVO supplier module — implementation baseline

Status: **isolated implementation branch; not deployed or migrated**.

## Source and adaptation
Adapted from the working partner onboarding in `XyLyX/zarbaft`:
- business profile and verified Supabase user identity;
- supplier-submitted products with initial five-SKU allocation;
- independent supplier and product review;
- immutable ownership, draft-only deletion and RLS;
- operator-only approvals.

OCCIVO-specific fields include supplier type (gift brand, artisan, packaging, fulfilment, fashion label, other), occasions, recipient types, personalization, packaging, delivery coverage, lead time and gift eligibility. No fashion-specific required attributes.

## Important isolation
The migration targets **only OCCIVO Supabase** (`vtpaxzptyyggapnlkoma`), never Zarbaft. It adds new `occivo_*` tables without changing existing gift requests, Atelier Neuf products, or published website. Run only after a database backup and review. It has not been applied.

## Security and work remaining before supplier launch
1. Implement verified supplier signup/login and a branded OCCIVO partner workspace, reusing Zarbaft UX patterns but not its database connection.
2. Add a private product-image bucket with owner-scoped upload policies and server-side MIME/size validation. Current `image_urls` field is only a staging data model; **do not accept untrusted arbitrary image URLs in production**.
3. Add operator review RPC with audit messages and MFA verification; no operator accounts have been created by this change.
4. Strengthen catalogue submission validation (delivery coverage, packaging promises, price, and inventory verification). Product approval must not itself publish to OCCIVO.
5. Expose only a separate operator-approved public catalogue view, with no supplier costs, contact details or unapproved products.
6. Connect approved products to concierge matching and fulfillment. Keep 30% standard markup as a configurable business rule, not an automatic published price.
7. Keep OCCIVO central payment/checkout work **separate** until merchant-of-record and multi-brand provider permissions are confirmed.
8. Add automated PostgreSQL RLS tests for cross-supplier reads, forbidden approvals, supplier status transitions and five-product limit. Test on a disposable database before applying migrations.

## Release gates
- Do not merge until the supplier portal, review service, image storage and automated access tests are completed.
- Do not deploy production or consume Netlify credits for this branch.
- Do not copy supplier data or credentials between projects.
- Do not imply that suppliers can currently onboard at occivo.com.

## Architecture
`Zarbaft private-label supplier module` (untouched)
→ design reuse
→ `OCCIVO-specific supplier onboarding and product approval`
→ `gift-eligible curated catalogue`
→ `OCCIVO concierge`
→ eventual central checkout/payment services.

The payment architecture must support separate brand attribution and tax/accounting obligations even if the provider permits one OCCIVO merchant account.
