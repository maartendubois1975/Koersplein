import { pathToFileURL } from 'node:url';
import { evidence, build as predecessors } from './athens-predecessors.mjs';
import { inspect } from './firds-listings.mjs';

export function merger(text, event, target) {
  const body = text.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
  const required = ['3904812 ΑΠ/19.12.2025','merger by absorption of “Piraeus Financial Holdings S.A.”',
    'by Piraeus Bank','has been completed','for one (1) existing common, registered, voting share',
    'the shareholder received one (1) new common, registered, voting', '1,235,953,028 new, ordinary',
    'Monday, 22.12.2025','last trading date on ATHEX prior to the completion of the Reverse Merger (16.12.2025)'];
  if (!required.every(s => body.includes(s)) || event?.type !== 'MERGERS_AND_ACQUISITIONS' ||
      event.status !== 'COMPLETED' || event.effectiveDate !== '2025-12-19T00:00:00Z' ||
      target.start !== '2025-12-22' || target.previous[0].end !== '2025-12-19') throw Error('MERGER_EVIDENCE');
  return { type:'REVERSE_MERGER', oldIsin:target.previous[0].isin, newIsin:target.isin,
    lastTradingDate:'2025-12-16', effectiveDate:'2025-12-19', newAdmission:target.start,
    exchange:{oldShares:1,newShares:1}, issuedShares:1235953028, recordedAt:event.recordedDate,
    announcementTime:null, firstExecutionVerified:false, newIssuerIPO:false, spliceAllowed:false };
}

export async function build(dir) {
  const {results} = await predecessors(dir);
  const sources = [], reviews = [];
  for (const target of results.filter(t => t.decision === 'DIFFERENT_LEI')) {
    const old = target.previous[0];
    const raw = await evidence(dir,old.lei,'https://api.gleif.org/api/v1/lei-records/'+old.lei,sources);
    const {data} = JSON.parse(raw);
    if (data.id !== old.lei) throw Error('GLEIF_IDENTITY');
    const {entity,registration} = data.attributes;
    const events = entity.eventGroups.flatMap(g => g.events).filter(e => e.status === 'COMPLETED' &&
      e.effectiveDate.slice(0,10) === old.end && Date.parse(e.recordedDate) <= Date.parse(sources.at(-1).observedAt));
    const row = {symbol:target.symbol,oldIsin:old.isin,oldLei:old.lei,oldName:entity.legalName.name,
      registration:registration.status, eventTypes:events.map(e => e.type), status:'UNRESOLVED'};
    if (target.symbol === 'TPEIR') {
      if (registration.status !== 'RETIRED' || entity.status !== 'INACTIVE' ||
          !entity.successorEntities.some(s => s.name === 'PIRAEUS BANK S.A.')) throw Error('SUCCESSOR');
      for (const item of [old,target]) {
        const url = 'https://registers.esma.europa.eu/solr/esma_registers_firds/select?q=isin%3A'+item.isin+'&wt=json&rows=200';
        const json = JSON.parse(await evidence(dir,item.isin,url,sources));
        const prior = item === old;
        const match = inspect({...item,mic:'XATH',type:prior?'EXIT':'ISSUER_PROFILE',effectiveDate:target.start},
          json,sources.at(-1).observedAt);
        const name = prior ? 'PIRAEUS FINANCIAL HOLDINGS S.A. (CR)' : 'PIRAEUS BANK S.A. (CR)';
        if (match.start !== item.start || (prior && match.end !== old.end) ||
            !json.response.docs.some(d => d.id === match.recordId && d.gnr_full_name === name)) throw Error('FIRDS_MERGER');
      }
      const url = 'https://www.piraeusbank.gr/en/business-banking/farmers/farming-news/Announcement-19-12-2025';
      row.transition = merger((await evidence(dir,'19',url,sources)).toString(),events.find(e => e.type === 'MERGERS_AND_ACQUISITIONS'),target);
      row.status = 'TERMS_CORROBORATED';
    }
    reviews.push(row);
  }
  return { retrospectiveOnly:true, modelInput:false, publicationApproved:false, sources, reviews };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(process.argv[2]),null,2));
}
