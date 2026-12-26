import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../../netlify/functions/admin-intelligence.mjs';
test('intelligence endpoint security and read-only contract',async()=>{
 const old=globalThis.fetch, key=process.env.SUPABASE_SECRET_KEY;
 process.env.SUPABASE_SECRET_KEY='test-only';
 let calls=[];
 const token='header.'+Buffer.from(JSON.stringify({sub:'founder',aal:'aal2'})).toString('base64url')+'.signature';
 const req=(method='GET',jwt=token)=>new Request('https://example.test/api/admin-intelligence',{method,headers:{Authorization:'Bearer '+jwt}});
 try{
 globalThis.fetch=async(url)=>{calls.push(url);return Response.json(url.includes('/auth/')?{id:'founder',email:'admin@occivo.com',email_confirmed_at:'2026-01-01'}:[{reference:'TEST',quantity:1,status:'NEW'}])};
 assert.equal((await handler(req('POST'))).status,405);assert.equal(calls.length,0);
 assert.equal((await handler(req('GET','invalid'))).status,403);assert.equal(calls.length,0);
 const weak='header.'+Buffer.from(JSON.stringify({sub:'founder',aal:'aal1'})).toString('base64url')+'.signature';
 assert.equal((await handler(req('GET',weak))).status,403);assert.equal(calls.length,1);
 const r=await handler(req());assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');
 const d=await r.json();assert.equal(d.curatedEnquiries.length,1);assert.equal(d.intelligence.creditBalance,null);assert.equal(d.publicationAuthorized,false);
 globalThis.fetch=async(url)=>url.includes('/auth/')?Response.json({id:'founder',email:'admin@occivo.com',email_confirmed_at:'2026-01-01'}):new Response('',{status:500});
 assert.equal((await handler(req())).status,503);
 }finally{globalThis.fetch=old;if(key===undefined)delete process.env.SUPABASE_SECRET_KEY;else process.env.SUPABASE_SECRET_KEY=key;}
});
