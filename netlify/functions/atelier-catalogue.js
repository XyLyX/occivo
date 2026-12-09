"use strict";
exports.handler=async(event)=>{
 if(event.httpMethod!=="GET")return {statusCode:405,body:"Method not allowed"};
 const url=process.env.SUPABASE_URL||"https://vtpaxzptyyggapnlkoma.supabase.co";
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.SUPABASE_SECRET_KEY;
 if(!key)return {statusCode:503,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},body:JSON.stringify({error:"Catalogue temporarily unavailable"})};
 try{
  const params=new URLSearchParams({select:"product_id,title,category,variant,occivo_price_aed,public_description,public_image_url",order:"title.asc",limit:"1000"});
  const category=(event.queryStringParameters||{}).category;
  if(category&&category.length<=90)params.set("category","eq."+category.replace(/[,()]/g,""));
  const res=await fetch(url+"/rest/v1/atelier_neuf_public_catalogue?"+params,{headers:{apikey:key,Authorization:"Bearer "+key,Accept:"application/json"}});
  if(!res.ok)throw new Error("Catalogue query failed");
  const rows=await res.json();
  // Customer-facing exclusions. Preserve source records for audit and possible restoration.
  const excludedCategories=new Set(["Resins","Essential Oils","Incense","Service","Smudge Sticks"]);
  const availableKitAssets=new Set(["AN-0001","AN-0010","AN-0019","AN-0022","AN-0023","AN-0024","AN-0038","AN-0067","AN-0084","AN-0088","AN-0110","AN-0281"]);
  const visibleRows=rows.filter(row=>!excludedCategories.has(row.category)).map(row=>row.category==="Kits & Gift Boxes"&&availableKitAssets.has(row.product_id)?{...row,kit_image_url:"/assets/atelier-neuf/kits/"+row.product_id+".webp"}:row);
  return {statusCode:200,headers:{"Content-Type":"application/json","Cache-Control":"public, max-age=60"},body:JSON.stringify({products:visibleRows})};
 }catch(e){return {statusCode:503,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},body:JSON.stringify({error:"Catalogue temporarily unavailable"})}}
};
