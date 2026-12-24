// Repository must implement atomic durable reservations and unique request IDs.
// No in-memory fallback; uncertain provider charges remain reserved.
export function createCreditLedger(repository){
 if(!repository||typeof repository.reserveAtomic!=='function'||typeof repository.settleAtomic!=='function')throw new Error('Durable ledger required');
 return {async reserve({requestId,credits,operation}){
 if(typeof requestId!=='string'||!requestId||!Number.isSafeInteger(credits)||credits<=0||typeof operation!=='string'||!operation)throw new Error('Invalid reservation');
 return repository.reserveAtomic({requestId,credits,operation});
 },async settle({requestId,status,chargedCredits}){
 if(typeof requestId!=='string'||!requestId||!['confirmed','uncertain'].includes(status))throw new Error('Invalid settlement');
 if(status==='confirmed'&&(!Number.isSafeInteger(chargedCredits)||chargedCredits<0))throw new Error('Invalid charge');
 return repository.settleAtomic({requestId,status,chargedCredits:status==='confirmed'?chargedCredits:null});
 }};
}
