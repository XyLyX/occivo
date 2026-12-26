// Node 20+. Public US retail catalogue, not UAE demand or wholesale evidence.
import {pathToFileURL} from 'node:url';
export async function retail({fetcher=fetch,now=new Date()}={}){
 const source='https://www.bestbuy.com/site/top-deals/pcmcat1563302969544.c';
 // No scraping or inferred access: official API requires a separately authorized key.
 const key=process.env.BESTBUY_API_KEY;
 if(!key)return {status:'unavailable',reason:'Authorized retail API key not configured',source,offers:[]};
 const endpoint='https://api.bestbuy.com/v1/products(onSale=true)?format=json&pageSize=50&show=sku,name,salePrice,regularPrice,url,manufacturer';
 const response=await fetcher(endpoint+'&apiKey='+encodeURIComponent(key),{signal:AbortSignal.timeout(20000)});
 if(!response.ok)return {status:'unavailable',reason:'Retail API HTTP '+response.status,source,offers:[]};
 const body=await response.json();
 if(!Array.isArray(body.products))throw new Error('Invalid retail response');
 return {status:'observed',offers:body.products.filter(p=>Number.isFinite(p.salePrice)&&p.salePrice>0&&p.sku&&p.url).map(p=>({id:String(p.sku),name:p.name,price:p.salePrice,currency:'USD',market:'US',source:p.url,provider:'Best Buy',observedAt:now.toISOString(),metric:'advertised retail price',manufacturer:p.manufacturer??null}))};
}
export function qualify({evidence=[],costs={},compliance='unknown',market='AE',now=new Date()}={}){
 const valid=evidence.filter(e=>{try{return e.market===market&&new URL(e.source).protocol==='https:'&&typeof e.origin==='string'&&e.origin.trim()&&Number.isFinite(Date.parse(e.observedAt))&&Date.parse(e.observedAt)<=now.getTime()&&now.getTime()-Date.parse(e.observedAt)<=7*86400000&&e.verified===true&&e.mode==='live'}catch{return false}});
 const demand=new Set(valid.filter(e=>e.metric==='purchase_demand').map(e=>e.origin.trim().toLowerCase()));
 const reasons=[];
 if(demand.size<2)reasons.push('Independent verified demand evidence missing');
 if(!valid.some(e=>e.metric==='supplier_quote'))reasons.push('Verified supplier quote missing');
 if(!valid.some(e=>e.metric==='retail_price'))reasons.push('Verified local retail comparison missing');
 if(compliance!=='verified_clear')reasons.push('Compliance not cleared');
 const fields=['saleRevenue','unit','freight','duty','tax','packaging','fulfilment','fees','returns','marketing'];
 const complete=fields.every(k=>Number.isFinite(costs[k])&&costs[k]>=0)&&costs.saleRevenue>0&&costs.currency==='AED';
 const contribution=complete?costs.saleRevenue-fields.slice(1).reduce((sum,k)=>sum+costs[k],0):null;
 if(contribution===null||contribution<=0)reasons.push('Positive contribution not established');
 return {status:reasons.length?'blocked':'human_review',reasons,contribution,currency:complete?'AED':null,commercialActionAuthorized:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{console.log(JSON.stringify(await retail(),null,2))}catch{console.error('Retail source unavailable');process.exitCode=1}}
