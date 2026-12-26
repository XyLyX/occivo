// Transport only. Exact endpoint paths and request schemas must be verified before enabling.
export function normalizeEstimate(value){return typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null;}
export function createNexscope({key,approvedEndpoints={},budget=0,fetcher=fetch}={}){
 let remaining=budget;
 return {remaining:()=>remaining,async request({operation,market,payload}={}){
 if(operation==='salesEstimates'&&market==='ae')return {status:'unsupported',remaining};
 const config=approvedEndpoints[operation];
 if(!key||!config||!Array.isArray(config.markets)||!config.markets.includes(market)||!Number.isSafeInteger(config.credits)||config.credits<=0||!Number.isSafeInteger(remaining)||remaining<config.credits)return {status:'blocked',remaining};
 let url;try{url=new URL(config.url)}catch{return {status:'blocked',remaining}}
 if(url.protocol!=='https:'||!['nexscope.ai','api.nexscope.ai','www.nexscope.ai'].includes(url.hostname)||url.username||url.password||url.port)return {status:'blocked',remaining};
 remaining-=config.credits;
 try{
 const r=await fetcher(url,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!r.ok)return {status:'unavailable',httpStatus:r.status,remaining};
 const body=await r.json();
 if(body.code!==0)return {status:'provider_error',remaining};
 return {status:'received_unverified',market,body,remaining};
 }catch{return {status:'unavailable',remaining}}
 }};
}
