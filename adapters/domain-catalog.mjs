/**
 * Server-side adapter over a host-approved public primary catalog. This does
 * not configure search or pass browsing tools to a model. Inject a connector
 * that queries its own fixed endpoint and returns primary bibliographic data.
 * The browser's default remains offline.
 */
export function createDomainCatalogProvider({searchPrimary,allowedOrigins,allowDiscovery=false,existingProvider}={}){
  if(!allowDiscovery||typeof searchPrimary!=='function')throw new Error('Configure and authorise a primary catalog connector.');
  const origins=new Set(allowedOrigins||[]);
  if(!origins.size||[...origins].some(value=>{
    try{const u=new URL(value);return u.protocol!=='https:'||u.origin!==value||!!u.port;}catch{return true;}
  }))throw new Error('Provide exact approved HTTPS origins for the returned source records.');
  return {
    id:'approved-primary-catalog',
    async curate({brief,records,mode}){
      if(mode!=='candidate-curation')throw new Error('Unsupported discovery operation.');
      const active=existingProvider?
        await existingProvider.curate({brief,records,mode}):{linkIds:[]};
      const found=await searchPrimary({
        topic:brief.name,inScope:brief.inScope,outOfScope:brief.outOfScope,
        timeAndRegion:brief.regionHorizon,publishers:brief.publishers,sourcePolicy:brief.sourcePolicy,
        limit:25,
      });
      if(!Array.isArray(found)||found.length>25)throw new Error('Catalog adapter returned an invalid shortlist.');
      const allowPublisher=new Set(brief.publishers.map(x=>x.toLowerCase()));
      const candidates=found.filter(record=>{
        try{
          const u=new URL(record.url);
          return origins.has(u.origin)&&!u.username&&!u.password&&
            (!allowPublisher.size||allowPublisher.has(record.publisher.toLowerCase()));
        }catch{return false;}
      }).map(({title,url,publisher,kind,description})=>({title,url,publisher,kind,description}));
      return {linkIds:active.linkIds,candidates,mode:'catalog',
        message:'Shortlisted public catalog metadata. All source candidates require review.'};
    },
  };
}
