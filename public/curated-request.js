"use strict";
(async()=>{
 const form=document.getElementById("curated-request"),status=document.getElementById("request-message"),summary=document.getElementById("selected-product");
 const productId=new URLSearchParams(location.search).get("product");
 if(!/^AN-\d{4}$/.test(productId||"")){summary.textContent="Invalid product selection. Return to the collection.";form.hidden=true;return}
 let item;
 try{const r=await fetch("/api/atelier-catalogue",{cache:"no-store"});if(!r.ok)throw Error();const data=await r.json();item=(data.products||[]).find(x=>x.product_id===productId);if(!item)throw Error();summary.textContent=item.title+(item.variant?" · "+item.variant:"")+" — indicative AED "+Number(item.occivo_price_aed).toFixed(2)+" per unit, excluding delivery."}catch{summary.textContent="This gift is not accepting requests right now.";form.hidden=true;return}
 form.addEventListener("submit",async e=>{
 e.preventDefault();if(!form.reportValidity())return;
 const button=form.querySelector('button[type="submit"]');button.disabled=true;status.textContent="Submitting your request…";
 const data=Object.fromEntries(new FormData(form).entries());data.product_id=productId;data.quantity=Number(data.quantity);data.customer_consent=data.customer_consent==="on";
 try{const r=await fetch("/api/curated-gift-request",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const out=await r.json();if(!r.ok||!out.accepted)throw Error(out.error||"Unable to confirm request");form.hidden=true;summary.textContent="Request received: "+out.reference+". Our concierge will respond within 24 hours with availability and your delivered quotation. Please keep this reference."}catch(err){status.textContent=err.message||"Unable to submit. Please try again.";button.disabled=false}
 });
})();
