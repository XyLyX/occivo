// Node 20+. Read-only public Wikimedia attention signals; not purchase demand.
import { pathToFileURL } from 'node:url';
export async function discover({fetcher=fetch, now=new Date()}={}) {
 const day=new Date(now.getTime()-2*86400000);
 const [y,m,d]=day.toISOString().slice(0,10).split('-');
 const url='https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/'+[y,m,d].join('/');
 const response=await fetcher(url,{headers:{'User-Agent':'OCCIVO research prototype/1.0 (occivo.com)'},signal:AbortSignal.timeout(20000)});
 if(!response.ok) throw new Error('Live source unavailable: '+response.status);
 const data=await response.json();
 const articles=data.items?.[0]?.articles;
 if(!Array.isArray(articles)||!articles.length) throw new Error('Live source returned no observations');
 return {mode:'live',source:url,observedAt:now.toISOString(),period:day.toISOString().slice(0,10),geography:'global English Wikipedia audience',metric:'pageviews; attention proxy only, not shopping demand',status:'requires_market_corroboration',signals:articles.filter(a=>typeof a.article==='string'&&Number.isFinite(a.views)&&!a.article.includes(':')&&a.article!=='Main_Page').slice(0,50).map(a=>({topic:a.article.replaceAll('_',' '),views:a.views,source:url,qualification:'unverified'}))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{console.log(JSON.stringify(await discover(),null,2))}catch(e){console.error(e.message);process.exitCode=1}}
