import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {validSessionDate} from '../../daily-session-view.mjs';
import {closedWindow} from './europe-session-window.mjs';

export const groups = {
  EQUITY:{prefix:'NordicEquity',markets:['XSTO','XHEL','XCSE','XICE']},
  BALTIC_EQUITY:{prefix:'BalticEquity',markets:['XTAL','XRIS','XLIT']}
};

export function indexUrl(group) {
  if (!Object.hasOwn(groups,group)) throw Error('UNKNOWN_ASSET_CLASS');
  return 'https://tradereports.nasdaq.com/api/regulatory/trade-reports?type=POST_TRADE&assetClass='+group;
}

// Filename dates are index labels only. A date-only file may overlap every minute file.
export function inspectIndex(group,raw,now) {
  const url=indexUrl(group);
  const {prefix,markets}=groups[group];
  const {reports,message}=JSON.parse(raw);
  if (message!==null||!Array.isArray(reports)||!reports.length) throw Error('INVALID_INDEX');
  const pattern=new RegExp('^'+prefix+'-posttrade-(\\d{4}-\\d{2}-\\d{2})(?:T([01]\\d|2[0-3])([0-5]\\d))?$');
  const days=new Map();
  const seen=new Set();
  for(const file of reports) {
    const match=typeof file==='string'&&pattern.exec(file);
    if (!match||!validSessionDate(match[1])||seen.has(file)) throw Error('INVALID_FILE');
    seen.add(file);
    const [,date,hour,minute]=match;
    if(!days.has(date)) days.set(date,{minutes:[],dated:false});
    if(hour===undefined) days.get(date).dated=true;
    else days.get(date).minutes.push(Number(hour)*60+Number(minute));
  }
  const sessions={};
  for (const mic of markets) {
    sessions[mic]=closedWindow(mic,now).map(date=>{
      const day=days.get(date);
      if (!day) return {date,status:'NOT_IN_INDEX'};
      const minutes=day.minutes.sort((a,b)=>a-b);
      const gaps=minutes.length?minutes.at(-1)-minutes[0]+1-minutes.length:null;
      return {date,status:day.dated?'CHECK_DATED_FILE_FIRST':'MINUTE_FILES_ONLY',
        minutes:minutes.length,interiorGaps:gaps};
    });
  }
  return {group,url,sha256:createHash('sha256').update(raw).digest('hex'),files:seen.size,
    sessions,scope:'INDEX_ONLY',downloadedTrades:0,storedPairs:0,publicationApproved:false,modelInput:false};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [group,file]=process.argv.slice(2);
  console.log(JSON.stringify(inspectIndex(group,readFileSync(file),new Date()),null,2));
}
