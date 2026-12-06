// User-authorized display calculations. These values never create a trade bar.
const date=value=>/^\d{4}-\d{2}-\d{2}$/.test(value??'')&&Number.isFinite(Date.parse(value));
const positive=value=>Number.isFinite(value)&&value>0;
export const calculatedTargetState=state=>({date:state.date,isin:state.isin,mic:state.mic,symbol:state.symbol,status:state.status,bar:state.bar??null,sourceClose:state.sourceClose??null});
export function calculatedDisplayPrices(policy,state,market,{open=null,close=null,currency='EUR'}={}){
 if(policy?.schemaVersion!==1||policy.scope!=='USER_REQUESTED_CALCULATED_DISPLAY_ONLY'||policy.authorization!=='EXPLICIT_USER_INSTRUCTION_2026_12_06'||!Array.isArray(policy.results)||
    !['XAMS','XBRU','XPAR','XDUB','XLIS'].includes(market)||!state||['TRADED','NOT_LISTED','MARKET_CLOSED'].includes(state.status)||!date(state.date))return null;
 const matches=policy.results.filter(r=>r.market===market&&r.date===state.date&&r.isin===state.isin&&r.mic===state.mic&&r.symbol===state.symbol);
 if(matches.length!==1)return null;
 const row=matches[0];
 if(row.currency!==currency||row.calculated!==true||row.executionVerified!==false||row.forModelUse!==false||!positive(row.value)||
    JSON.stringify(row.targetState)!==JSON.stringify(calculatedTargetState(state))||
    ![row.targetSnapshotSha256,row.anchorSnapshotSha256].every(x=>/^[a-f0-9]{64}$/.test(x??''))||
    row.anchor?.isin!==state.isin||row.anchor?.mic!==state.mic||row.anchor?.symbol!==state.symbol||row.anchor?.currency!==currency)return null;
 if(row.field==='open'&&row.method==='PREVIOUS_SESSION_DISPLAY_CLOSE'&&!positive(open)&&positive(close)&&date(row.anchor.date)&&row.anchor.date<state.date&&positive(row.anchor.close)&&row.value===row.anchor.close){
  return {open:row.value,close,calculated:true,field:'open',method:row.method,anchorDate:row.anchor.date,label:'Berekende opening · slot vorige beursdag'};
 }
 if(row.field==='close'&&row.method==='CURRENT_SESSION_OPEN'&&positive(open)&&!positive(close)&&row.anchor.date===state.date&&row.anchor.open===open&&row.value===open){
  return {open,close:row.value,calculated:true,field:'close',method:row.method,anchorDate:state.date,label:'Berekend slot · opening van dezelfde beursdag'};
 }
 return null;
}
