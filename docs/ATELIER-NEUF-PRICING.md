# Atelier Neuf — OCCIVO pricing policy (V1)

Founder decision: OCCIVO customer-facing price uses a fixed 30% markup on the verified Atelier Neuf supplier price, denominated in AED.

- Formula: `occivo_price_aed = round(supplier_price_aed * 1.30, 2)` (standard half-up currency rounding).
- This is markup, not a 30% gross margin.
- Never show supplier price, procurement records, or markup to customers.
- Supplier price must be verified, numeric, positive, current, and tied to a variant/SKU. Missing or unverified prices: no automatic quote or public price.
- Confirm stock, image permissions, delivery and final payable amount before any customer offer.
- Delivery, packaging, payment fees and applicable taxes must be assessed separately; do not silently treat 30% markup as guaranteed profit. Do not automatically change the founder's 30% rule.
- This rule applies to Atelier Neuf Bank; Gifttoeveryone is a separate bank.
- Customer-facing product catalogue integration remains pending; this file records the rule for the implementation.
