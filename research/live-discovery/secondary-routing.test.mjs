import test from 'node:test';
import assert from 'node:assert/strict';
import {routeSecondary} from './secondary-routing.mjs';
const now=Date.parse('2026-12-25T12:00:00Z');
function fixture(){
 const base={opportunityId:'p1',runId:'r1',market:'AE',mode:'live',secondaryReuseAllowed:true,retentionAllowed:true,verification:'verified',measurement:'observed',source:'https://example.com',observedAt:'2026-12-24',expiresAt:'2026-12-26',score:80,outcome:'pass'};
 const evidence=['quality','safety','authenticity','compliance','supplier_reliability','fulfilment','supplier_quote','retail_price','availability','moq','volume_pricing'].map(metric=>({...base,metric,origin:'fixture'}));
 evidence.push(...['purchase','search','reviews'].map(signal=>({...base,signal,origin:signal})));
 return {opportunityId:'p1',runId:'r1',now,evidence,premium:{status:'premium_positioning_rejected',reasons:['mass_market']},costs:{currency:'AED',saleRevenue:100,unit:40,freight:5,duty:5,tax:5,packaging:5,fulfilment:5,fees:5,returns:5,marketing:5}};
}
test('eligible fixture only reaches founder review with no actions',()=>{const r=routeSecondary(fixture());assert.equal(r.status,'secondary_review');assert.deepEqual(r.categories,['bulk']);assert.equal(r.contribution,20);assert.equal(r.discoveryCredits,0);assert.equal(r.publicationAuthorized,false);assert.equal(r.purchaseAuthorized,false)});
test('premium eligible is not diverted',()=>{const f=fixture();f.premium.status='premium_eligible';assert.equal(routeSecondary(f).status,'not_routed')});
test('shared safety failure blocks even with passing record',()=>{const f=fixture();f.evidence.push({...f.evidence[1],outcome:'fail'});assert.equal(routeSecondary(f).status,'blocked')});
test('missing reuse permission holds',()=>{const f=fixture();f.evidence.forEach(e=>e.secondaryReuseAllowed=false);assert.equal(routeSecondary(f).status,'pending_evidence')});
test('wrong run evidence holds',()=>{const f=fixture();f.evidence.forEach(e=>e.runId='other');assert.equal(routeSecondary(f).status,'pending_evidence')});
test('India evidence cannot establish UAE eligibility',()=>{const f=fixture();f.evidence.forEach(e=>e.market='IN');assert.equal(routeSecondary(f).status,'pending_evidence')});
test('expired evidence holds',()=>{const f=fixture();f.evidence.forEach(e=>e.expiresAt='2026-12-24');assert.equal(routeSecondary(f).status,'pending_evidence')});
test('negative contribution blocks',()=>{const f=fixture();f.costs.unit=100;assert.equal(routeSecondary(f).status,'blocked')});
test('same origin aliases do not inflate demand',()=>{const f=fixture();f.evidence.filter(e=>e.signal).forEach((e,i)=>e.origin=i?' SOURCE ':'source');assert.equal(routeSecondary(f).status,'pending_evidence')});
test('unknown rejection reason cannot route',()=>{const f=fixture();f.premium.reasons.push('unsafe');assert.equal(routeSecondary(f).status,'not_routed')});
