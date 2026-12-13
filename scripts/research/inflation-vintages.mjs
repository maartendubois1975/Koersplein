import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { releases } from './first-year-windows.mjs';
import { validatePointInTimeEvents } from './external-signals.mjs';

const files = ['cpi_08122026','ppi_08132026','ppi_09102026','cpi_09112026','ppi_10152026','ppi_11132026'];
export async function capture(dir) {
  const known = await releases();
  const events = [];
  for (const file of files) {
    const raw = await readFile(join(dir,file));
    const html = raw.toString();
    const text = html.replace(/\s+/g,' ');
    const [,month,day,releaseId] = text.match(/8:30 a\.m\. \(ET\) \w+, (\w+) (\d+), 2026 (USDL-26-\d+)/) ??
      (() => {
        const [,id,m,d] = text.match(/embargoed until (USDL 26-\d+) 8:30 a\.m\. \(ET\) \w+, (\w+) (\d+), 2026/);
        return [null,m,d,id];
      })();
    const instant = new Date(month+' '+day+', 2026 '+(month==='November'?'13':'12')+':30:00 UTC');
    const date = instant.toISOString().slice(0,10);
    const local = new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit'});
    if (local.format(instant)!=='08:30' || file.slice(4,8)!==date.slice(5).replace('-','')) throw Error('RELEASE_DATE');
    const available_at = instant.toISOString().replace('.000Z','Z');
    const n = instant.getUTCMonth();
    const period = i=>'2026-'+String(i).padStart(2,'0');
    const kind = file.slice(0,3);
    const id = 'bls-'+kind+'-'+period(n)+'-first-release';
    const sourceSha256 = createHash('sha256').update(raw).digest('hex');
    const existing = known.find(e=>e.id===id);
    const event = {id,family:'inflation',event_at:available_at,available_at,releaseId,geography:'US',
      source:'US Bureau of Labor Statistics',sourceUrl:'https://www.bls.gov/news.release/archives/'+file+'.htm',sourceSha256};
    if (kind==='ppi') {
      const row = html.split('id="ppi_nrtable1.r.2"')[1].split('</tr>')[0];
      const values = [...row.matchAll(/class="datavalue">(-?\d+\.\d+)</g)].map(m=>Number(m[1]));
      if (!row.includes('>Final demand<') || values.length!==7) throw Error('PPI_TABLE');
      event.measurement = {name:'final_demand_ppi_monthly_seasonally_adjusted',value:values.at(-1),unit:'percent'};
      event.vintage = Object.fromEntries(values.slice(13-n).map((v,i)=>[period(i+7),v]));
    } else {
      const [,value] = text.match(/Over the last 12 months, the all items index increased (\d+\.\d+) percent before seasonal adjustment/);
      event.measurement = {name:'headline_cpi_year_over_year',value:Number(value),unit:'percent'};
    }
    if (existing && (existing.sourceSha256!==sourceSha256 || existing.available_at!==available_at ||
        existing.measurement.value!==event.measurement.value)) throw Error('ARCHIVE_CONFLICT');
    events.push(event);
  }
  return {schemaVersion:1,coverage:'PILOT_INCOMPLETE',events:validatePointInTimeEvents(events)};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await capture(process.argv[2]),null,2));
}
