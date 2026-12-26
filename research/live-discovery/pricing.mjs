// All monetary inputs are integer fils, excluding recoverable VAT.
export function priceTier({quantity,unit,freight,duty,tax,packaging,fulfilment,fees,returns,marketing,saleRevenue}={}){
 const fields=[unit,freight,duty,tax,packaging,fulfilment,fees,returns,marketing,saleRevenue];
 if(!Number.isSafeInteger(quantity)||quantity<1||!fields.every(v=>Number.isSafeInteger(v)&&v>=0)||saleRevenue===0)return {status:'pending_evidence'};
 const totalCost=unit*quantity+fields.slice(1,-1).reduce((a,b)=>a+b,0);
 if(!Number.isSafeInteger(totalCost))return {status:'pending_evidence'};
 const contribution=saleRevenue-totalCost;
 return {status:contribution>0?'review':'blocked',currency:'AED',quantity,totalCostFils:totalCost,contributionFils:contribution,margin:contribution/saleRevenue,publicationAuthorized:false};
}
