import {checkedIssuerPdf} from './issuer-pdf-source.mjs';
import {createHash} from 'node:crypto';
import {cleanProfile} from './company-profile-review.mjs';
const hash=v=>createHash('sha256').update(typeof v==='string'||Buffer.isBuffer(v)?v:JSON.stringify(v)).digest('hex');
// Individually reviewed issuer security-reference pages. This is a research allowlist,
// not a price-provider approval or an inference of a primary listing.
export const germanIssuerAuthorities={
 DE000A0LE3J1:"https://www.readcrest.com/de/news/readcrest-capital-ag-trading-update-following-the-sale-of-the-uk-care-home-busin-8eb487f1-3fcf-4ffb-adeb-db9f758c71a1-en",
 DE000A161N22:"https://libero-football-finance.com/investors/",
 DE000A1TNUT7:"https://www.dbag.com/shareholder-relations/shares/",
 DE000A3MQRK6:"https://rostra.ag/wp-content/uploads/2026/04/GroupBericht_IFRS_DE_2025_RostraAG.pdf",
 DE0006201403:"https://www.peh.de/wp-content/uploads/2026/05/Uebertragungsbericht_07.05-v2.pdf",
 DE000A0HN5C6:"https://ir.deutsche-wohnen.com/media/document/99f3d7fd-4da7-42e2-92c9-e07c3011557e/assets/DEUTSCHE_WOHNEN_SE_Annual_Report_2025.pdf",
 DE000DWS1007:"https://download.dws.com/download/asset/1d22908eed144d429630790998464575",
 DE000A41YCM0:"https://www.eqs-news.com/news/corporate/the-naga-group-ag-confirms-fy-2025-revenues-and-reports-stronger-than-expected-ebitda/85e2797a-e843-46c1-a009-4f3ad05768b1_en",
 DE000A40ZVU2:"https://www.eqs-news.com/news/corporate/umt-united-mobility-technology-ag-positives-halbjahresergebnis-2026-neuausrichtung-auf-agentic-ai-wirkt-ab-dem-vierten-quartal/fb32b58e-d085-4823-85b6-00d51c542dba",
 DE000A41YGH1:"https://medondo.com/en/mitteilungen-medondo-holding-ag/medondo-ag-schliesst-exklusive-partnerschaft-mit-howareyoudoc-ab-ki-plattform-pranavia-fuer-zahnarzt-und-kfo-praxen-in-deutschland/",
 DE000A0LR4P1:"https://www.eqs-news.com/company/hwa-ag/news/5b83c2da-ea7c-11e8-902f-2c44fd856d8c",
 DE000A2AAA75:"https://www.eqs-news.com/de/company/seven-principles-ag/berichte/5b7b13d8-ea7c-11e8-902f-2c44fd856d8c",
 DE0005909006:"https://more-ir.de/media/document/a0fcc732-b896-4a9b-89b3-166ffe6cc67a/assets/DE0005909006-JA-2025-EQ-E-00.pdf?disposition=inline",
 DE000UNSE026:"https://www.eqs-news.com/company/uniper-se/reports/5c2341c1-ea7c-11e8-902f-2c44fd856d8c",
 DE000A2N4H07:"https://ir.westwing.com/media/document/f68abf37-9ca9-47ea-8147-b065448687e7/assets/DE000A2N4H07-JA-2025-EQ-E-00.pdf?disposition=inline",
 DE000A40ZTT8:"https://corporate.tin-inn.com/media/document/c015934f-7d88-4514-8776-0ac2164eebe8/assets/Geschaftsbericht_2025_final_.pdf",
 DE000ENAG999:"https://more-ir.de/media/document/6bb71e70-66e4-402e-8472-a905fe13bf12/assets/DE000ENAG999-JA-2025-EQ-E-00.pdf?disposition=inline",
 DE000A2DA588:"https://www.maxautomation.com/media/document/693f0b98-d4cf-4ce9-8ab9-80c4935c80fd/assets/2026_Q2_Halbjahresfinanzbericht_final_VO.pdf?disposition=inline",
 DE000A2GS609:"https://www.eqs-news.com/media/document/5ff3ff19-51e4-492f-bb72-ca69bce7e5c2/assets/260629_Geschaftsbericht_FINAL.pdf",
 DE0007257503:"https://www.ceconomy-mms.com/api/documents/file/adhoc_CECONOMY_301126_en.pdf",

 DE000A0B9N37:"https://investor-relations.jdcgroup.de/wp-content/uploads/JDCGROUP_GB2025_DE_RZ.pdf",
 DE000TRAT0N7:"https://ir.traton.com/media/document/5065daad-8647-417c-9594-68267e86f900/assets/DE000TRAT0N7-JA-2024-EQ-E-01.pdf",
 DE000ZEAL241:"https://ir-api.eqs.com/media/document/dcfffe29-c219-43e8-b015-d64ed8ae859a/assets/20260326_Zeal_Network_Geschafts.pdf?disposition=inline",
 DE000ENER6Y0:"https://www.omterra.com/content/omterra/global/en/home/investor-relations/share.html",
 DE000A0N3EU3:"https://cgre.ag/wp-content/uploads/2025/12/1_Einberufungsunterlage_final.pdf",
 DE000SAFH001:"https://corporate.safholland.com/en/investor-relations/share/basic-data-share",
 DE000A2GSU42:"https://www.brockhaus-technologies.com/en/",
 DE000A3MQR99:"https://gbs-ag.com/investor-relations/aktie/",

 DE0008435967:"https://www.nuernberger.com/investor-relations/equity-story/aktie/",
 DE000A1X3XX4:"https://branicks.com/investor-relations/die-aktie/informationen/",
 DE000A40AEG0:"https://www.pentixapharm.com/investors/stock-information",
 DE000A1RFMY4:"https://www.rcm-ag.de/investor-relations/",
 DE000A1TNWJ4:"https://www.mpc-oceanic.com/shareholders/share-research",
 DE000A41YDL0:"https://pyramid-ag.com/investor-relations/aktie/",
 DE000A40ZUV2:"https://www.ascory-bank.de/en/investor-relations/company-portrait",
 DE000A14KRD3:"https://www.deutsche-konsum.de/investor-relations/aktie/basisdaten",

 DE0007165607:"https://www.sartorius.com/en/company/sartorius-ag-investor-relations/shares",
 DE0008019001:"https://www.pfandbriefbank.com/investoren/aktieninvestoren/aktie/",
 DE0007203705:"https://investor-relations.snpgroup.com/en/stock-information/",
 DE000A0XFSF0:"https://www.demire.ag/en/share/",
 DE000A2NB650:"https://ir.mutares.com/en/share/",
 DE000FTG1111:"https://flatexdegiro.com/English/investor-relations/share/default.aspx",
 DE000A3DSV01:"https://www.cantourage.com/en/investors",
 DE000A40QVM8:"https://www.innoscripta.com/en-de/investors/share-and-analysts/basic-information",
 DE000A0KE043:"https://mvise-group.de/",
 DE0006618309:"https://www.chaptersgroup.com/investors-relations/",
 DE000A40ET13:"https://www.audius.de/de/investor-relations/aktie",
 DE000A0LR936:"https://www.steico.com/fileadmin/user_upload/Investor_Relations/2026_Releases/2026_Stock_market_releases/STEICO_corporate-news_annual-report-2025_DEU_en_20260428.pdf",
 DE000A3H2333:"https://www.hamborner.de/wp-content/uploads/2026/12/HAMBORNER-REIT-AG_Company-Presentation_December-2026.pdf",

 DE0007446007:'https://www.takkt.de/investoren/aktie/basisdaten-chart/',
 DE0001262152:'https://bs-ag.com/investor-relations/unternehmensdaten/',
 DE0005103006:'https://www.adtran-networks.com/en/about-us/investors/stock-information',
 DE0005156236:'https://schweizer.ag/unternehmen/investor-relations/',
 DE0005167902:'https://www.3u.net/en/investor-relations/the-share/',
 DE0005209589:'https://artec.de/de/investor-relations/boerseninfomationen.html',
 DE0006061104:'https://hms-ag.com/de/investor-relations/daten-zur-aktie/',
 DE0006577109:'https://www.nanorepro.com/investoren/aktie',
 DE0007480204:'https://www.deutsche-euroshop.de/investor-relations/service/fragen-antworten',
 DE0007830572:'https://daldrup.eu/en/ir/',
 DE000A0MSN11:'https://www.nynomic.com/',
 DE000A0MZ4B0:'https://www.delignit-ag.de/en/investor-relations/shares.html',
 DE000A0XYG76:'https://rohstoff.de/en/investors/share-and-bonds',
 DE000A13SX22:'https://www.hella.com/de/Investor-Relations/Aktie-267/',
 DE000A161077:'https://www.ernst-russ.de/de/investorrelations.html',
 DE000A2G8ZX8:'https://www.pyrum.net/pyrum-innovations-ag-beschliesst-bezugsrechtskapitalerhoehung-gegen-bareinlagen-aus-genehmigtem-kapital-im-umfang-von-bis-zu-eur-223-millionen/',
 DE0006208408:'https://www.kap.de/investor-relations/aktie/eckdaten',
 DE0005580005:'https://www.dierig.de/investor-relations/hauptversammlung',
 DE000A0JM2M1:'https://www.blue-cap.de/en/investor-relations/share-information/',
 DE0007030009:'https://www.rheinmetall.com/en/investor-relations/share/basic-information',
 DE0005439004:'https://www.continental.com/en/investors/shares/share-data/',
 DE000A3E00M1:'https://www.ionos-group.com/investor-relations/share/details-on-the-share.html',
 DE000A1ML7J1:'https://www.vonovia.com/en/investors/share-information/basic-information',
 DE000A0Z2ZZ5:'https://www.freenet.ag/en/investor-relations/share/basic-data/index.html',
 DE000FRE5EN2:'https://www.fresenius.com/share',
 DE000TUAG505:'https://www.tuigroup.com/en/investors/share',
 DE000A2NB601:'https://www.jenoptik.com/investors/aktie',
 DE000A12DM80:'https://www.scout24.com/en/investor-relations/share/basic-data',
 DE000A255G02:'https://enapterag.de/investor-relations/aktien/',
 DE000A3E5E55:'https://ringmetall.de/investor-relations/die-aktie/',
 DE000PFSE253:'https://www.pfisterer.com/en/shareprice',
 DE000A1681X5:'https://www.singulus.com/share/',
 DE0007667107:'https://www.vossloh.com/en/vossloh-stock',
 DE0007074007:'https://www.kws.com/corp/en/investors/kws-share/',
 DE0005202303:'https://www.quirinprivatbank.de/ueber-uns/investor-relations',
 DE000A1K0201:'https://gesco.de/en/investor-relations/shares',
 DE0006200108:'https://indus.eu/investors/share-coverage/',
 DE000A0ETBQ4:'https://www.mbb.com/en/investor-relations/shares.html',
 DE0005140008:'https://investor-relations.db.com/share/share-information/share-information',
 DE0005190003:'https://www.bmwgroup.com/en/investor-relations/aktie.html',
 DE0007100000:'https://group.mercedes-benz.com/investors/share/',
 DE0008430026:'https://www.munichre.com/en/company/investors/shares.item-10214c02cd4b6f0efbde93202648b8f7.html',
 DE0005557508:'https://www.telekom.com/en/about-us/company-profile',
 DE0007164600:'https://www.sap.com/investors/en/stock/basic-data.html',
 DE0007236101:'https://www.siemens.com/en-us/company/investor-relations/share-bonds-rating/basic-data-key-share-figures/',
 DE000BASF111:'https://www.basf.com/global/en/investors/share-and-adrs/share-overview',
 DE0006231004:'https://www.infineon.com/about/investor/corporate-governance/managers-transactions',
 DE0005552004:'https://group.dhl.com/en/investors/shares/share-performance.html',
 DE0007037129:'https://www.rwe.com/en/investor-relations/rwe-share/share-at-a-glance/',
};
export const pdfAuthorities={"DE000A3MQRK6":{"sha256":"5a383a6413806246a55e00c1d9c3c94598f2cd7753b120528524503dfcc812e6","textSha256":"64dc1ca52beef2ef1697b32ab987581fbf93624beb15416f93ad89eb831e1678","documentDate":"2025"},"DE0006201403":{"sha256":"d2e07e15c100cf568ae8124795e7c708e4edbc59acde0ac50e95ee14640d37c6","textSha256":"3b69791ac95afab345cb8f3a0a71082043e8f0af434715ddafbb0605b82e7ff5","documentDate":"2026-05-07"},"DE000A0HN5C6":{"sha256":"a3807fba70bc1a4859feb24074f41380f8ef1d30e90efafdaae79548e5779314","textSha256":"16870d126a018780a90158c21af1cfdc8f5f1aeff7d99faa8fd3890cce14251d","documentDate":"2025"},"DE000DWS1007":{"sha256":"cd4e61e1e79f5adbda0cc2a4ffc4441f41c9a185c66b5eedacf2a374974ef6a7","textSha256":"2c5d193d50273c3e62407f976d5da9a1c20598b1abccdc2163c269098118d95c","documentDate":"2025"},"DE000A0LR936":{"sha256":"3287636aaa2c2b7fd04c9931b08e8d82eaf2a2410075424e2726fbc3e5a53f66","textSha256":"a14a7eb1757d918629ffb557bc1fb0a773cb2a0cd9476980b4379e129886aaf2","documentDate":"2026-04-28"},"DE000A3H2333":{"sha256":"a822c90147410681ca80a452451571ecaaae81efb94a55545e411db3f0269aa3","textSha256":"a76cdb5ca0635de10eef1d9c96a2d659b4844d7db785a052e23c21209a332dfd","documentDate":"2026-12"},"DE000A0B9N37":{"sha256":"fe2fecab471d85de630a6549902d417fad16a0f5552ed72940af78e753708add","textSha256":"9e890cc796eff046c6a00c3f23eb686c7b769ead9331bbefd061d3435ca9e1d2","documentDate":"2025"},"DE000TRAT0N7":{"sha256":"0567a7afa67d9ed2df89540fefcf6eb67f1a580b995c805480e9e8a040b60fab","textSha256":"803e5ac6349bd00936ceed01bd0f5da08aa35c1f9aa37fcd9bbfad7ff21985d0","documentDate":"2024"},"DE000ZEAL241":{"sha256":"f550cf228f77599cd53435ecfb0c9c12afbc8b9ebdaabb69ab039ca9fdc46713","textSha256":"29155cfa2e8f9a605b4f3ccae53c6238fa240f4ffaedd680e1ec773b7bb83ae0","documentDate":"2025"},"DE000A0N3EU3":{"sha256":"c486645dcb6f2c9d8c4dc209a46b90d54a7320fc1f34f82ddd118819aa7d4d4d","textSha256":"ffc0699931311bc100cbbe378634e16094e07e5e5ee62c6e00c00a4ec15e8ec8","documentDate":"2026-01-29"},"DE000A2N4H07":{"sha256":"6e2ac04d6be360a15312eba16314c82801105a0a2312d0a43891fc3a664116cb","textSha256":"27e196cef09270c1609a318c54ed83214e60296e918ef7cab392fe2520f187ec","documentDate":"2025"},"DE000A40ZTT8":{"sha256":"5cd7f4d22dae3b7720d2ee7f5b7b8e421b7ce0e50f3fa28e55e749dc206a4083","textSha256":"58290f1b53a5b19a482670f56dd80e2611d9811ff8e193b790e55fcd79064f8e","documentDate":"2025"},"DE000ENAG999":{"sha256":"b4dbb934d683e3cddac1731144ff36c05ce4cff8cdd4cdf9770b33f9bdbdd1ca","textSha256":"911c187e61af181c5ac8574cbfed7f6aa31aa6222071b25d13653347bc91b23f","documentDate":"2025"},"DE000A2DA588":{"sha256":"f7ab2838c6a33603c144f2ec831123eb7e22faf2bcd92e32f8742798a99d9b4a","textSha256":"eb99ab59009eb8840c37e9dbd450dbba526c269e455b257611d87691289e1a63","documentDate":"2026-06-30"},"DE000A2GS609":{"sha256":"a6c1f4623be5b2816417e8a12a97c5703ecd09235b2c274dd9bb90b842c03c09","textSha256":"a9b0def770940722650d08e437afa80ce279767c29900bc8adc953d0453fe4f6","documentDate":"2025"},"DE0007257503":{"sha256":"1c3a1d88f095bfdc4c753fcfa6d58c813bf34c5d844c6911fc8f015774c50de4","textSha256":"aa273e93c693c956d5a809b218770a9525b73ebe62d99bdcd57cc570437a09b2","documentDate":"2026-11-30"},"DE0005909006":{"sha256":"a9056d9f2789947fa0a800a701814a690c533078243310641f203a46f85e398e","textSha256":"0d7f49e598de85c85c2823b31feb5ae7bb1e76ee7883e006118cd94bced7ebde","documentDate":"2025"}};
export const pdfBusinessSources={"DE000TRAT0N7":{"url":"https://annualreport.traton.com/2025/en/assets/downloads/TRA_GB25_EN.pdf","sha256":"d62b4e4cae9be441f4635bebd94a45e46b44385ef60df4d743341c55d11e3039","textSha256":"3650f84f73a76bb1faabe0262530b0d470c8a9f7e55aac94afe5e89138834aae","documentDate":"2025"},"DE000UNSE026":{"url":"https://www.eqs-news.com/media/document/9cce18bc-1d29-48bb-a8dc-a67e6e7edcd6/assets/DE000UNSE026-Q3-2026-EQ-E-00.pdf","sha256":"c2724c629295577598531e2411d7559b8e241535ab481b579fe624f6dad67a37","textSha256":"ca9ca8e383d823ce4b24205b07cdce6335cd3eeafbf96bf0caa1d1bddfd51318","documentDate":"2026-09-30"}};
const text=raw=>cleanProfile(raw.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<!--[\s\S]*?-->/g,' '));
function bound(authorityUrl,sourceUrl){const a=new URL(authorityUrl),s=new URL(sourceUrl),domain=a.hostname.replace(/^(www|group|investor-relations|ir)\./,'');return a.protocol==='https:'&&s.protocol==='https:'&&(s.hostname===domain||s.hostname.endsWith('.'+domain));}
export function projectGermanIssuerBusiness(source,authority,share,{excerpt,activity,issuerNameExcerpt}={}){
 const pdf=pdfAuthorities[share.isin];
 let authorityText,sourceText;try{authorityText=pdf?checkedIssuerPdf(authority,{url:germanIssuerAuthorities[share.isin],...pdf}):text(authority.raw);sourceText=source.format==='PDF_TEXT'?checkedIssuerPdf(source,pdfBusinessSources[share.isin]??(pdf?{url:germanIssuerAuthorities[share.isin],...pdf}:null)):text(source.raw);}catch{throw Error('GERMAN_BUSINESS_SOURCE');}
 const validAuthority=pdf?true:typeof authority.raw==='string'&&hash(authority.raw)===authority.sha256;
 if(authority.url!==germanIssuerAuthorities[share.isin]||!validAuthority||(source.format!=='PDF_TEXT'&&hash(source.raw)!==source.sha256)||!bound(authority.url,source.url))throw Error('GERMAN_BUSINESS_SOURCE');
 const stock=authorityText.replace(/\b([A-Z]{2})\s+([A-Z0-9]{9}\d)\b/g,'$1$2'),body=sourceText;
 if(!new RegExp('\\b'+share.isin.split('').join('\\s*')+'\\b').test(stock)||!issuerNameExcerpt||!stock.includes(issuerNameExcerpt)||!activity||!excerpt||!body.includes(excerpt)||excerpt.split(/\s+/).length>25||excerpt.split(/\s+/).length<5||!Number.isFinite(Date.parse(source.retrievedAt))||!Number.isFinite(Date.parse(authority.retrievedAt)))throw Error('GERMAN_BUSINESS_FACTS');
 const proof={schemaVersion:1,scope:'REVIEWED_GERMAN_ISSUER_BUSINESS_ONLY',mic:'XETR',isin:share.isin,issuerId:share.issuerId,symbol:share.symbol,authorityUrl:authority.url,authoritySha256:authority.sha256,authorityRetrievedAt:authority.retrievedAt,...(pdf?{authorityFormat:'PDF_TEXT',authorityTextSha256:pdf.textSha256,authorityDocumentDate:pdf.documentDate}:{}),sourceUrl:source.url,sourceSha256:source.sha256,retrievedAt:source.retrievedAt,...(source.format==='PDF_TEXT'?{sourceFormat:'PDF_TEXT',sourceTextSha256:hash(source.text),sourceDocumentDate:(pdfBusinessSources[share.isin]??pdf).documentDate}:{}),issuerNameExcerpt,identityBinding:'REVIEWED_ISSUER_SECURITY_PAGE_EXACT_ISIN',excerpt,activity,primaryListingVerified:false};return {...proof,metadataSha256:hash(proof)};
}
function validBusinessSourceProof(p){const pin=pdfBusinessSources[p.isin]??(pdfAuthorities[p.isin]?{url:germanIssuerAuthorities[p.isin],...pdfAuthorities[p.isin]}:null);if(pin&&p.sourceUrl===pin.url)return p.sourceFormat==='PDF_TEXT'&&p.sourceSha256===pin.sha256&&p.sourceTextSha256===pin.textSha256&&p.sourceDocumentDate===pin.documentDate;return p.sourceFormat===undefined&&p.sourceTextSha256===undefined&&p.sourceDocumentDate===undefined;}
export function applyGermanIssuerBusinesses(catalog,report){
 if(catalog.mic!=='XETR'||report?.scope!=='REVIEWED_GERMAN_ISSUER_BUSINESS_REPORT'||report.publicationApproved!==false||!Number.isFinite(Date.parse(report.reviewedAt))||!Array.isArray(report.results)||new Set(report.results.map(p=>p.isin)).size!==report.results.length)throw Error('GERMAN_BUSINESS_REPORT');
 const shares=catalog.shares.map(s=>({...s}));for(const p of report.results){const share=shares.find(s=>s.isin===p.isin),{metadataSha256,...fields}=p;if(!share||p.scope!=='REVIEWED_GERMAN_ISSUER_BUSINESS_ONLY'||p.mic!=='XETR'||p.issuerId!==share.issuerId||p.symbol!==share.symbol||p.authorityUrl!==germanIssuerAuthorities[p.isin]||(pdfAuthorities[p.isin]?(p.authorityFormat!=='PDF_TEXT'||p.authoritySha256!==pdfAuthorities[p.isin].sha256||p.authorityTextSha256!==pdfAuthorities[p.isin].textSha256||p.authorityDocumentDate!==pdfAuthorities[p.isin].documentDate):p.authorityFormat!==undefined)||!validBusinessSourceProof(p)||p.identityBinding!=='REVIEWED_ISSUER_SECURITY_PAGE_EXACT_ISIN'||!bound(p.authorityUrl,p.sourceUrl)||p.primaryListingVerified!==false||metadataSha256!==hash(fields)||![p.sourceSha256,p.authoritySha256].every(s=>/^[a-f0-9]{64}$/.test(s??''))||![p.retrievedAt,p.authorityRetrievedAt].every(s=>Number.isFinite(Date.parse(s))&&Date.parse(s)<=Date.parse(report.reviewedAt))||!p.activity||p.excerpt.split(/\s+/).length>25)throw Error('GERMAN_BUSINESS_REVIEW_PROOF');share.operatingCompanyStatus='VERIFIED_OPERATING';share.operatingCompanyEvidence=p.sourceUrl;share.operatingActivity=p.activity;share.operatingCompanyReviewDecision='OPERATING_BUSINESS_ISSUER_DOCUMENT';share.operatingCompanyDocumentSha256=p.metadataSha256;}
 return {...catalog,shares};
}

// On-demand research collection. Uses the existing source projection and skips
// confirmed activities; this is neither a scheduler nor a publication adapter.
export async function collectGermanIssuerBusinessSources(catalog,requests,{fetchImpl=globalThis.fetch,now=()=>new Date()}={}){
 if(catalog.mic!=='XETR'||!Array.isArray(requests)||new Set(requests.map(r=>r.isin)).size!==requests.length)throw Error('GERMAN_BUSINESS_COLLECTION_SCOPE');
 const results=new Array(requests.length),rawSources=[];let cursor=0;
 async function get(url,authorityUrl){
  for(let n=0;n<3;n++){
   if(!bound(authorityUrl,url))throw Error('GERMAN_BUSINESS_COLLECTION_DOMAIN');
   const r=await fetchImpl(url,{redirect:'manual',signal:AbortSignal.timeout(25000)});
   if([301,302,307,308].includes(r.status)){url=new URL(r.headers.get('location'),url).href;continue;}
   if(!r.ok)throw Error('HTTP_'+r.status);
   const raw=await r.text();if(raw.length>2_000_000)throw Error('GERMAN_BUSINESS_COLLECTION_SIZE');
   return {url,raw,sha256:hash(raw),retrievedAt:now().toISOString()};
  }throw Error('GERMAN_BUSINESS_COLLECTION_REDIRECT_LIMIT');
 }
 await Promise.all([0,1].map(async()=>{for(;;){const i=cursor++;if(i>=requests.length)return;const request=requests[i],share=catalog.shares.find(s=>s.isin===request.isin);
  if(share?.operatingCompanyStatus==='VERIFIED_OPERATING'){results[i]={isin:request.isin,status:'SKIPPED_CONFIRMED_ACTIVITY'};continue;}
  try{
   if(pdfAuthorities[request.isin])throw Error('PDF_AUTHORITY_REQUIRES_REVIEWED_EXTRACTION');
   const authorityUrl=germanIssuerAuthorities[request.isin];if(!share||!authorityUrl||!bound(authorityUrl,request.sourceUrl))throw Error('GERMAN_BUSINESS_COLLECTION_TARGET');
   const authority=await get(authorityUrl,authorityUrl),source=await get(request.sourceUrl,authorityUrl);
   const proof=projectGermanIssuerBusiness(source,authority,share,request);
   results[i]={isin:request.isin,status:'PROJECTION_REQUIRES_REVIEW',proof};rawSources.push({isin:request.isin,authority,source});
  }catch(e){results[i]={isin:request.isin,status:'SOURCE_UNRESOLVED',reason:e.message};}
 }}));
 return {report:{scope:'UNREVIEWED_GERMAN_ISSUER_BUSINESS_COLLECTION',publicationApproved:false,reviewedAt:now().toISOString(),results},rawSources};
}
