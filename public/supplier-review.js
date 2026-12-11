"use strict";
const BASE="https://vtpaxzptyyggapnlkoma.supabase.co",KEY="sb_publishable_8RVKrrjBGnF5q6bbHRSi9w_K575VkTZ";
const $=id=>document.getElementById(id);
let jwt="",factor="";
const say=s=>{$("message").textContent=s};
const show=(id,v)=>$(id).classList.toggle("hidden",!v);
const unpack=async r=>{const x=await r.json().catch(()=>({}));if(!r.ok)throw Error(x.message||x.msg||x.error_description||x.error||"Request failed");return x};
async function auth(path,body,method="POST"){return unpack(await fetch(BASE+"/auth/v1/"+path,{method,headers:{"apikey":KEY,"Content-Type":"application/json",...(jwt?{"Authorization":"Bearer "+jwt}:{})},body:body?JSON.stringify(body):undefined,cache:"no-store"}))}
async function rest(path,body){return unpack(await fetch(BASE+"/rest/v1/"+path,{method:body?"POST":"GET",headers:{"apikey":KEY,"Authorization":"Bearer "+jwt,"Content-Type":"application/json",...(body?{Prefer:"return=minimal"}:{})},body:body?JSON.stringify(body):undefined,cache:"no-store"}))}
async function enter(){
 const me=await auth("user",null,"GET");
 if(!me.email_confirmed_at)throw Error("Verified email required.");
 const factors=(me.factors||[]).filter(f=>f.factor_type==="totp"&&f.status==="verified");
 if(!factors.length)throw Error("Enroll a verified TOTP authenticator in OCCIVO administrator operations first.");
 factor=factors[0].id;show("login",false);show("mfa",true);
}
$("auth").addEventListener("submit",async e=>{e.preventDefault();try{const d=new FormData(e.target);const x=await auth("token?grant_type=password",{email:d.get("email"),password:d.get("password")});jwt=x.access_token;await enter();say("Password accepted. Complete MFA.");}catch(err){say(err.message)}});
$("verify").addEventListener("submit",async e=>{e.preventDefault();try{const challenge=await auth("factors/"+factor+"/challenge",{});const v=await auth("factors/"+factor+"/verify",{challenge_id:challenge.id,code:new FormData(e.target).get("code")});jwt=v.access_token;if(!jwt)throw Error("MFA token unavailable");await load();show("mfa",false);show("dashboard",true);say("Operator session verified.");}catch(err){say(err.message)}});
$("logout").addEventListener("click",()=>{jwt="";show("dashboard",false);show("login",true);say("Signed out.");});
function item(parent,title,details,supplier,product){const div=document.createElement("div");div.className="item";const b=document.createElement("button");b.className="btn btn-secondary";b.textContent="Review";b.addEventListener("click",()=>{$("decision").elements.target_supplier.value=supplier;$("decision").elements.target_product.value=product||"";$("decision").scrollIntoView({behavior:"smooth"});});const p=document.createElement("p");p.textContent=details;const h=document.createElement("strong");h.textContent=title;div.append(h,p,b);parent.append(div)}
async function load(){
 // RLS + MFA-gated operator role determine which records are visible.
 const [suppliers,products]=await Promise.all([rest("occivo_suppliers?select=id,business_name,supplier_type,country,status&order=created_at.desc&limit=200"),rest("occivo_supplier_products?select=id,supplier_id,sku,title,category,status,gift_eligible&order=created_at.desc&limit=200")]);
 $("suppliers").replaceChildren();$("products").replaceChildren();
 for(const s of suppliers)item($("suppliers"),s.business_name,s.supplier_type+" · "+s.country+" · "+s.status,s.id,null);
 for(const p of products)item($("products"),p.title,p.sku+" · "+p.category+" · "+p.status,p.supplier_id,p.id);
}
$("decision").addEventListener("submit",async e=>{e.preventDefault();try{const d=new FormData(e.target);if(!d.get("target_supplier"))throw Error("Select an application or product.");await rest("rpc/occivo_review_supplier",{target_supplier:d.get("target_supplier"),target_product:d.get("target_product")||null,next_status:d.get("next_status"),note:d.get("note"),publish_gift:d.has("publish_gift")});await load();e.target.reset();say("Decision recorded.");}catch(err){say(err.message)}});
