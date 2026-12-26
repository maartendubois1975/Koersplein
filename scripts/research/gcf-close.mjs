// Normalized offline comparison, never an authorization or an official bar.
// Nasdaq Nordic Market Model 2026:06, Appendix J, p.117.
// https://www.nasdaq.com/docs/2026/11/05/Nasdaq_Nordic_Market_Model_2026_06.pdf
// SHA256 32094d9ddce7d0be9e0cbbf160e1357ba92fee7a21aaf84cdee60508e504ca7c
function decimal(value){
  if(typeof value!=='string'||value.length>40||!/^\d+(?:\.\d+)?$/.test(value)||!/[1-9]/.test(value))return null;
  const [whole,frac='']=value.split('.');
  return whole.replace(/^0+(?=\d)/,'')+'.'+frac.replace(/0+$/,'');
}

export function compareClose(message,line,observed){
  if(!message||message.feed!=='GCF'||message.type!=='ORDER_BOOK_SUMMARY'||
     message.transition!=='POST_TRADE'||message.field!=='OFFICIAL_CLOSE')
    return 'CLOSE_BASIS_REVIEW';
  for(const k of ['date','mic','segment','isin','symbol','currency']){
    if(!line[k]||message[k]!==line[k])return 'CLOSE_IDENTITY_REVIEW';
  }
  if(!line.book||message.book!==line.book)return 'CLOSE_BOOK_UNBOUND';
  const close=decimal(message.value);
  if(!close||!decimal(observed))return 'CLOSE_FORMAT_REVIEW';
  return close===decimal(observed)?'CLOSE_MATCH_REQUIRES_PROOF':'CLOSE_CONFLICT';
}

// Compare only a normalized executed opening auction. Indicative equilibrium
// prices and continuous trades never establish the official opening field.
export function compareAuction(message,line,observed){
  if(!message||message.type!=='OPENING_AUCTION'||message.state!=='EXECUTED'||
     !Number.isSafeInteger(message.quantity)||message.quantity<=0)return 'OPEN_BASIS_REVIEW';
  for(const k of ['date','mic','segment','isin','symbol','currency','book']){
    if(!line[k]||message[k]!==line[k])return 'OPEN_IDENTITY_REVIEW';
  }
  const open=decimal(message.value);
  if(!open||!decimal(observed))return 'OPEN_FORMAT_REVIEW';
  return open===decimal(observed)?'OPEN_MATCH_REQUIRES_PROOF':'OPEN_CONFLICT';
}
