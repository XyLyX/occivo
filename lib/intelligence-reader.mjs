// Server only. Never import into public browser assets.
export async function readIntelligence({env=process.env,fetcher=fetch}={}){
 const url=env.INTELLIGENCE_DEV_URL;
 const key=env.INTELLIGENCE_DEV_SECRET_KEY;
 if(!url||!key)return {status:"not_connected",discoveryRuns:null,creditBalance:null,opportunities:null};
 if(url!=="https://zihhnlizyppfeikgnctb.supabase.co")throw Error("Unexpected intelligence project");
 const response=await fetcher(url+"/rest/v1/rpc/intelligence_summary",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:"{}",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error("Intelligence unavailable");
 const data=await response.json();
 if(!data||!Number.isSafeInteger(data.discoveryRuns)||data.discoveryRuns<0||!Number.isSafeInteger(data.opportunities)||data.opportunities<0||!(data.creditBalance===null||Number.isSafeInteger(data.creditBalance)&&data.creditBalance>=0))throw Error("Invalid intelligence summary");
 return {status:"connected",discoveryRuns:data.discoveryRuns,opportunities:data.opportunities,creditBalance:data.creditBalance};
}
