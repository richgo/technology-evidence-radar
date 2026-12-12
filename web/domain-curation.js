'use strict';
(() => {
  const colors=['#a4b9ff','#ef9ccd','#9be0af','#f6bc83','#75dce7'];
  const common=new Set(['a','an','the','for','and','or','its','with','on','in','of','to','be','know','we','will','this','that','case','include','excluding','show','review','technology','technologies','domain','evidence','finance','financial']);
  const clean=v=>typeof v==='string'?v.trim():'';
  const words=s=>[...new Set(clean(s).toLowerCase().match(/[\p{L}\p{N}-]{3,}/gu)||[])].filter(w=>!common.has(w));
  function required(v,label,min=3,max=1000){
    v=clean(v);
    if(v.length>max||v.split(/\s+/).filter(Boolean).length<min||/\b(?:TBD|TODO|placeholder)\b/i.test(v))throw new Error('Make '+label+' specific before approving the brief.');
    return v;
  }
  function validateBrief(brief,domains){
    const name=clean(brief?.name);
    if(name.length<3||name.length>70||/[\n\r\t]/.test(name))throw new Error('Use a domain name of 3–70 characters.');
    if(domains.some(d=>d.toLowerCase()===name.toLowerCase()))throw new Error('That domain already exists.');
    const purpose=required(brief.purpose,'the decision or purpose'),inScope=required(brief.inScope,'what is in scope'),
      outOfScope=required(brief.outOfScope,'what is out of scope'),regionHorizon=required(brief.regionHorizon,'the region and time horizon',2),
      sourcePolicy=required(brief.sourcePolicy,'the source policy'),researchQuestion=required(brief.researchQuestion,'the testable question'),
      successSignal=required(brief.successSignal,'a measurable success signal');
    if(inScope.toLowerCase()===outOfScope.toLowerCase())throw new Error('In scope and out of scope need to be distinct.');
    if(!/\d/.test(successSignal))throw new Error('Include a numeric target in the research signal. It remains a question, not an HDD hypothesis.');
    const assumptions=(Array.isArray(brief.assumptions)?brief.assumptions:[]).slice(0,12).map(a=>{
      const statement=required(a.statement,'the assumption',5),disconfirm=required(a.disconfirm,'its disconfirmation rule',5);
      if(statement.toLowerCase()===disconfirm.toLowerCase())throw new Error('The disconfirmation rule must be distinct from the assumption.');
      return {statement,disconfirm,status:'unvalidated'};
    });
    if(!assumptions.length)throw new Error('Record at least one assumption and how to disconfirm it.');
    const publishers=[...new Set((Array.isArray(brief.publishers)?brief.publishers:[]).map(clean).filter(Boolean))].slice(0,30);
    if(publishers.some(p=>p.length>180))throw new Error('Use one publisher name per entry.');
    const bulkSources=clean(brief.bulkSources);
    if(bulkSources.length>50000)throw new Error('Paste up to 100 source entries or 50,000 characters in one brief.');
    const seedSources=Array.isArray(brief.seedSources)?brief.seedSources.slice():[];
    if(seedSources.length>100)throw new Error('Paste up to 100 source entries in one brief.');
    return {name,purpose,inScope,outOfScope,regionHorizon,sourcePolicy,publishers,assumptions,researchQuestion,successSignal,bulkSources,seedSources};
  }
  function normalizeBulk(brief){
    const lines=brief.bulkSources.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    if(lines.length+brief.seedSources.length>100)throw new Error('Paste up to 100 source entries in one brief.');
    const out=lines.map((line,i)=>{
      let [title,url,publisher,kind,description]=line.split('\t').map(s=>s.trim());
      if(/^https:\/\//i.test(title)&&!url){url=title;title='';}
      if(!url&&line.includes(','))throw new Error('Line '+(i+1)+': paste a URL or use tab-separated columns, not commas.');
      try{
        const link=globalThis.ATLAS_INGESTION.publicUrl(url);
        return {url:link.href,title:title||('Link to review · '+link.hostname),
          publisher:publisher||link.hostname,kind:kind||'Unclassified',
          description:description||'User-nominated link. Title, scope and publisher require verification before admission.'};
      }catch(err){throw new Error('Source line '+(i+1)+': '+err.message);}
    });
    return [...out,...brief.seedSources];
  }
  function definition(brief,defs,now){
    const raw=brief.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'domain';
    const used=new Set(defs.map(x=>x.id));let id='custom-'+raw,i=2;
    while(used.has(id))id='custom-'+raw+'-'+i++;
    const {seedSources,bulkSources,...publicBrief}=brief;
    return {id,name:brief.name,color:colors[defs.length%colors.length],status:'candidate',brief:publicBrief,createdAt:now};
  }
  function suggestions(brief,records){
    const inScope=[brief.name,brief.purpose,brief.inScope].join(' ');
    const terms=words(inScope);
    const preferred=[
      /bank for international settlements|\bbis\b|bank of england|european central bank/i,
      /google|microsoft|openai|world wide web consortium|ietf|national institute of standards/i,
      /joint|princeton|stanford|monetary authority|mastercard|visa|linux foundation/i,
    ];
    const from=records.map(r=>{
      const title=r.title.toLowerCase(), corpus=[r.title,r.description,r.publisher,r.domains.join(' ')].join(' ').toLowerCase();
      const score=terms.reduce((sum,w)=>sum+(title.includes(w)?4:corpus.includes(w)?1:0),0);
      return {r,score:score+(score&&preferred.some(x=>x.test(r.publisher))?.4:0)};
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.r.publisher.localeCompare(b.r.publisher));
    const used=new Set();
    return from.filter(x=>{const publisher=x.r.publisher.toLowerCase();if(used.has(publisher))return false;used.add(publisher);return true;})
      .slice(0,7).map(({r})=>({title:r.title,url:r.url,publisher:r.publisher,reason:'Existing public primary-source candidate matched to your scope. Still needs review.'}));
  }
  const local=Object.freeze({id:'local-domain-curation',async curate({brief,records}){
    const named=new Set(brief.publishers.map(p=>p.toLowerCase()));
    const picks=suggestions(brief,records.filter(r=>named.has(r.publisher.toLowerCase())));
    const linkIds=picks.map(p=>records.find(r=>r.url===p.url)?.id).filter(Boolean);
    return {linkIds,candidates:[],mode:'local',message:'Curated from your pasted entries and matching registry sources. No live catalog was queried.'};
  }});
  globalThis.ATLAS_DOMAIN_CURATOR={validateBrief,normalizeBulk,definition,suggestions,local};
})();
