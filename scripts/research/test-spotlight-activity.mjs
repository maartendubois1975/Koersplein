import assert from 'node:assert/strict';
import {profile} from './spotlight-activity.mjs';

const url='https://spotlightstockmarket.com/en/companies/irtrade?InstrumentId=XSAT123';
const row={market:'XSAT',entity:'ACTIVE_GENERAL',local:{url,mic:'XSAT',symbol:'ABC B'}};
const html='<title>Example (ABC B) | Spotlight</title><a href="'+url.replace('irtrade','irabout')+
  '" class="menu__link is--active"></a><div class="ir-intro__body"><p>'+
  'Example designs and builds <b>equipment</b> for water purification.</p></div>';
assert.equal(profile(row,html).text,'Example designs and builds equipment for water purification.');
for(const changed of [html.replace('123','124'),html.replace('ABC B','ABC'),html+html])
  assert.throws(()=>profile(row,changed),/PROFILE_IDENTITY/);
assert.throws(()=>profile(row,html.replace('ir-intro','missing')),/DESCRIPTION_REVIEW/);
assert.throws(()=>profile({...row,issue:'REVIEW'},html),/NOT_SELECTED/);
console.log('Spotlight activity checks passed');
