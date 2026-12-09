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
  return {statusCode:200,headers:{"Content-Type":"application/json","Cache-Control":"public, max-age=60"},body:JSON.stringify({products:rows})};
 }catch(e){return {statusCode:503,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},body:JSON.stringify({error:"Catalogue temporarily unavailable"})}}
};
