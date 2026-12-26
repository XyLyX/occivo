import {readIntelligence} from "../../lib/intelligence-reader.mjs";
import {json,db,validateAdmin,ready} from "../../lib/server.mjs";
export default async function handler(request){
 if(request.method!=="GET")return json(405,{error:"Method not allowed"});
 if(!ready())return json(503,{error:"Configuration unavailable"});
 try{
 if(!await validateAdmin(request))return json(403,{error:"Verified administrator MFA required"});
 const enquiries=await db("curated_gift_requests?select=reference,product_id,quantity,status,created_at,response_due_at&order=created_at.desc&limit=100");
 if(!Array.isArray(enquiries))throw Error("Invalid enquiry response");
 return json(200,{curatedEnquiries:enquiries,truncated:enquiries.length===100,intelligence:await readIntelligence().catch(()=>({status:"unavailable",discoveryRuns:null,creditBalance:null,opportunities:null})),publicationAuthorized:false});
 }catch{return json(503,{error:"Intelligence or curated enquiry data unavailable"});}
}
export const config={path:"/api/admin-intelligence",rateLimit:{action:"rate_limit",aggregateBy:"ip",windowSize:60,windowLimit:30}};
