"use strict";
(async function(){
 const root=document.getElementById("atelier-products");if(!root)return;
 const select=document.getElementById("atelier-category");
 const status=document.getElementById("atelier-status");
 let products=[];
 try{
  const response=await fetch("/api/atelier-catalogue",{cache:"no-store"});
  if(!response.ok)throw new Error("Unavailable");
  const result=await response.json();products=Array.isArray(result.products)?result.products:[];
  // Defense in depth: do not render discontinued categories even with stale API data.
  const excludedCategories=new Set(["Resins","Essential Oils","Incense","Service","Smudge Sticks"]);
  products=products.filter(p=>!excludedCategories.has(p.category));
  const categories=[...new Set(products.map(p=>p.category).filter(Boolean))].sort();
  for(const cat of categories){const o=document.createElement("option");o.value=cat;o.textContent=cat;select.append(o)}
  function render(){
   root.replaceChildren();
   const filtered=products.filter(p=>!select.value||p.category===select.value);
   if(!filtered.length){status.textContent="Our selection is being prepared. Ask the concierge to explore Atelier Neuf gifting options.";return}
   status.textContent=filtered.length+" curated options";
   for(const p of filtered){
    const article=document.createElement("article");article.className="tile";
    const label=document.createElement("div");label.className="eyebrow";label.textContent=p.category||"Atelier Neuf";
    const title=document.createElement("h3");title.textContent=p.title+(p.variant?" · "+p.variant:"");
    const price=document.createElement("p");price.textContent="Indicative gift price: AED "+Number(p.occivo_price_aed).toFixed(2);
    const a=document.createElement("a");a.className="btn btn-primary";a.textContent="Select gift and request quote";
    a.href="/curated-request.html?product="+encodeURIComponent(p.product_id);
    {const img=document.createElement("img");img.src=p.kit_image_url||p.public_image_url||"/assets/atelier-neuf/kits/AN-0001.webp";img.onerror=()=>{if(p.kit_image_url&&img.src.includes("/assets/atelier-neuf/kits/")){img.onerror=null;img.src=p.public_image_url||"/assets/atelier-neuf/kits/AN-0001.webp"}};img.alt=p.kit_image_url||p.public_image_url?p.title:"Illustrative gift presentation; product-specific image unavailable";img.loading="lazy";img.style.cssText="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:5px";article.prepend(img)}const note=document.createElement("p");note.className="muted small";note.textContent=p.category==="Kits & Gift Boxes"?"Images are illustrative. Gift box contents, presentation and availability may vary. Your OCCIVO concierge will confirm the exact selection and final quotation before purchase.":"Availability, final price and delivery are confirmed by OCCIVO before any offer.";article.append(label,title,price,note,a);root.append(article);
   }
  }
  select.addEventListener("change",render);render();
 }catch(e){status.textContent="The collection is temporarily unavailable. Please contact our concierge.";root.replaceChildren()}
})();
