"use strict";
const json=(statusCode,data)=>({statusCode,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},body:JSON.stringify(data)});
exports.handler=async(event)=>{
 if(event.httpMethod!=="POST")return json(405,{error:"Method not allowed"});
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.SUPABASE_SECRET_KEY;
 const url=process.env.SUPABASE_URL||"https://vtpaxzptyyggapnlkoma.supabase.co";
 if(!key)return json(503,{error:"Request service unavailable"});
 let body;try{body=JSON.parse(event.body||"{}")}catch{return json(400,{error:"Invalid request"})}
 if(body.honeypot)return json(400,{error:"Invalid request"});
 const fields=["product_id","customer_email","customer_name","delivery_country","delivery_city","delivery_area","delivery_address_line1"];
 if(fields.some(k=>typeof body[k]!=="string"||!body[k].trim()||body[k].length>300)||!/^AN-\d{4}$/.test(body.product_id)||!Number.isInteger(body.quantity)||body.quantity<1||body.quantity>50||body.customer_consent!==true||!/^\S+@\S+\.\S+$/.test(body.customer_email))return json(400,{error:"Please complete the required details"});
 const headers={apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"return=representation"};
 const product=await fetch(url+"/rest/v1/atelier_neuf_public_catalogue?product_id=eq."+encodeURIComponent(body.product_id)+"&select=product_id,category",{headers});
 if(!product.ok)return json(503,{error:"Request service unavailable"});
 const listed=await product.json();const excludedCategories=new Set(["Resins","Essential Oils","Incense","Service","Smudge Sticks"]);
 if(!listed.length||excludedCategories.has(listed[0].category))return json(409,{error:"This product is not currently accepting requests"});
 const permitted=["product_id","quantity","customer_email","customer_name","customer_phone","recipient_name","delivery_country","delivery_city","delivery_area","delivery_address_line1","delivery_address_line2","delivery_postal_code","delivery_instructions","customer_consent"];
 const data={};for(const field of permitted){if(body[field]!==undefined)data[field]=typeof body[field]==="string"?body[field].trim().slice(0,300):body[field]}
 try{const res=await fetch(url+"/rest/v1/curated_gift_requests?select=reference,response_due_at",{method:"POST",headers,body:JSON.stringify(data)});
 if(!res.ok)return json(503,{error:"Unable to confirm request"});const saved=await res.json();return json(201,{accepted:true,reference:saved[0].reference,response_due_at:saved[0].response_due_at})}catch{return json(503,{error:"Unable to confirm request"})}
};
