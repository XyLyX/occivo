"use strict";
const BASE="https://vtpaxzptyyggapnlkoma.supabase.co";
const KEY="sb_publishable_8RVKrrjBGnF5q6bbHRSi9w_K575VkTZ";
const $=id=>document.getElementById(id);
let token="",uid="",profile=null,products=[],selected=null;
const tell=s=>{$("message").textContent=s};
const parse=async r=>{const x=await r.json().catch(()=>({}));if(!r.ok)throw Error(x.message||x.msg||x.error_description||x.error||"Request failed");return x};
async function auth(path,body){return parse(await fetch(BASE+"/auth/v1/"+path,{method:"POST",headers:{"apikey":KEY,"Content-Type":"application/json"},body:JSON.stringify(body)}))}
async function rest(path,{method="GET",body,headers={}}={}){return parse(await fetch(BASE+"/rest/v1/"+path,{method,headers:{"apikey":KEY,"Authorization":"Bearer "+token,"Content-Type":"application/json",...headers},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"}))}
function setVisible(id,visible){$(id).classList.toggle("hidden",!visible)}
function fill(form,data){for(const el of form.elements){if(!el.name||!(el.name in data))continue;const v=data[el.name];if(el.type==="checkbox")el.checked=!!v;else el.value=Array.isArray(v)?v.join(", "):v??""}}
function values(form){const d=new FormData(form);return Object.fromEntries([...d.entries()].filter(([k])=>k!=="intent"))}
function csv(s){return String(s||"").split(",").map(v=>v.trim()).filter(Boolean)}
function text(tag,value){const n=document.createElement(tag);n.textContent=String(value??"");return n}
async function load(){
 const me=await parse(await fetch(BASE+"/auth/v1/user",{headers:{"apikey":KEY,"Authorization":"Bearer "+token},cache:"no-store"}));
 if(!me.email_confirmed_at)throw Error("Verify your email before accessing supplier records.");
 uid=me.id;
 const [a,b,c]=await Promise.all([
 rest("occivo_suppliers?select=*&id=eq."+encodeURIComponent(uid)),
 rest("occivo_supplier_products?select=*&supplier_id=eq."+encodeURIComponent(uid)+"&order=created_at.asc"),
 rest("occivo_supplier_reviews?select=decision,message,created_at,product_id&supplier_id=eq."+encodeURIComponent(uid)+"&order=created_at.desc")
 ]);
 profile=a[0]||null;products=b;
 setVisible("login",false);setVisible("studio",true);
 if(profile){fill($("business"),profile);$("business-status").textContent="Review status: "+profile.status;$("business").querySelector("button").disabled=profile.status!=="needs_information";}
 else $("business-status").textContent="Introduce your business before submitting products.";
 $("products").replaceChildren();
 for(const p of products){const div=text("div","");div.className="item";div.append(text("strong",p.title+" · "+p.status+" · "+p.sku));const btn=text("button","Open");btn.type="button";btn.addEventListener("click",()=>openProduct(p));div.append(btn);$("products").append(div)}
 $("new").disabled=!profile||products.length>=5;
 $("reviews").replaceChildren(...c.map(x=>text("p",new Date(x.created_at).toLocaleDateString()+" · "+x.decision+" · "+x.message)));
}
$("auth").addEventListener("click",e=>{if(e.target.name==="intent")$("auth").dataset.intent=e.target.value});
$("auth").addEventListener("submit",async e=>{e.preventDefault();try{const d=values(e.currentTarget),intent=e.submitter?.value||e.currentTarget.dataset.intent||"signin";if(intent==="signup"){await auth("signup",{email:d.email,password:d.password});tell("Account created. Confirm your email, then sign in.");return;}const r=await auth("token?grant_type=password",{email:d.email,password:d.password});token=r.access_token;await load();tell("Signed in.");}catch(err){tell(err.message)}});
$("signout").addEventListener("click",()=>{token="";uid="";selected=null;setVisible("studio",false);setVisible("login",true);tell("Signed out.");});
$("business").addEventListener("submit",async e=>{e.preventDefault();try{const d=values(e.currentTarget);const payload={...d,id:uid,status:"submitted"};if(profile)await rest("occivo_suppliers?id=eq."+uid,{method:"PATCH",body:{...d,status:"submitted"}});else await rest("occivo_suppliers",{method:"POST",body:payload});await load();tell("Business introduction submitted.");}catch(err){tell(err.message)}});
function openProduct(p){selected=p;setVisible("product",true);fill($("product"),p);$("images").textContent=(p.image_urls?.length||0)+" image(s) uploaded";$("submit-review").disabled=!["draft","needs_information"].includes(p.status);$("product").querySelector("button[type=submit]").disabled=!["draft","needs_information"].includes(p.status);}
$("new").addEventListener("click",async()=>{try{if(!profile)throw Error("Submit your business first.");if(products.length>=5)throw Error("Five product limit reached.");const body={supplier_id:uid,sku:"DRAFT-"+Date.now(),title:"New product",description:"Please describe this product",category:"Gift",supplier_price:1,currency:"AED",lead_time_days:1};const rows=await rest("occivo_supplier_products?select=*",{method:"POST",body,headers:{Prefer:"return=representation"}});await load();openProduct(rows[0]);tell("Draft created. Replace the placeholder details before submission.");}catch(err){tell(err.message)}});
function payload(){const f=$("product"),d=values(f);return {sku:d.sku.trim(),title:d.title.trim(),description:d.description.trim(),category:d.category.trim(),supplier_price:Number(d.supplier_price),currency:d.currency.trim().toUpperCase(),lead_time_days:Number(d.lead_time_days),delivery_countries:csv(d.delivery_countries),occasions:csv(d.occasions),recipient_types:csv(d.recipient_types),packaging_details:d.packaging_details||"",personalization_available:f.elements.personalization_available.checked,gift_packaging_available:f.elements.gift_packaging_available.checked,image_rights_confirmed:f.elements.image_rights_confirmed.checked};}
$("product").addEventListener("submit",async e=>{e.preventDefault();try{if(!selected)throw Error("Select a draft");await rest("occivo_supplier_products?id=eq."+selected.id,{method:"PATCH",body:payload()});await load();openProduct(products.find(p=>p.id===selected.id));tell("Draft saved.");}catch(err){tell(err.message)}});
$("image").addEventListener("change",async e=>{try{if(!selected||!["draft","needs_information"].includes(selected.status))throw Error("Only editable drafts accept images");const file=e.target.files[0];if(!file)return;if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>10485760)throw Error("Use JPEG, PNG or WebP under 10 MB.");const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[file.type];const n=(selected.image_urls||[]).length+1;if(n>5)throw Error("Maximum five images.");const path=uid+"/"+selected.id+"/"+n+"."+ext;const res=await fetch(BASE+"/storage/v1/object/occivo-supplier-images/"+path,{method:"POST",headers:{"apikey":KEY,"Authorization":"Bearer "+token,"Content-Type":file.type,"x-upsert":"false"},body:file});await parse(res);await rest("occivo_supplier_products?id=eq."+selected.id,{method:"PATCH",body:{image_urls:[...(selected.image_urls||[]),path]}});await load();openProduct(products.find(p=>p.id===selected.id));tell("Image uploaded privately.");}catch(err){tell(err.message)}});
$("submit-review").addEventListener("click",async()=>{try{if(!selected)throw Error("Select a product.");const data=payload();if(!selected.image_urls?.length||!data.image_rights_confirmed)throw Error("Upload an authorized image before submission.");await rest("occivo_supplier_products?id=eq."+selected.id,{method:"PATCH",body:{...data,status:"submitted"}});await load();setVisible("product",false);tell("Product submitted for OCCIVO review.");}catch(err){tell(err.message)}});
