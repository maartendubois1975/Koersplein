import { inspectDailyBarIntegrity } from './scripts/cloudflare/europe-run-policy.mjs';
const DAY = 86_400_000;
export function tradedHistoryRows(rows) {
  const dates = rows.map(row => row.date).sort();
  if (!dates.length) return { bars: [], excluded: 0, conflicts: [] };
  const checked = inspectDailyBarIntegrity({ bars: rows }, { startDate: dates[0], endDate: dates.at(-1) });
  return { ...checked, excluded: rows.length - checked.bars.length };
}
const PERIODS = { '1M': 1, '3M': 3, '6M': 6, '1J': 12, '3J': 36, '5J': 60, '10J': 120, MAX: null };

const validDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(date+'T00:00:00Z').toISOString().slice(0,10) === date;
const finite = (value) => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
const money = (value, currency = 'EUR') => new Intl.NumberFormat('nl-NL', {
  style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2
}).format(Number(value));
const shortDate = (value) => new Intl.DateTimeFormat('nl-NL', {
  day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'
}).format(new Date(`${value}T00:00:00Z`));

export function validateHistoryDocument(document, identity) {
  if (!document || document.schemaVersion !== 1 || !Array.isArray(document.bars)) throw new Error('Historieformaat wordt niet herkend');
  const instrument = document.instrument || {};
  if (instrument.isin !== identity.isin || instrument.symbol !== (identity.symbol||identity.ticker) || instrument.mic !== (identity.mic||'XAMS')) throw new Error('Historie-identiteit wijkt af');
  const seen = new Set();
  const bars = document.bars.map((bar) => ({
    date: String(bar.date || ''),
    open: finite(bar.open) ? Number(bar.open) : null,
    high: finite(bar.high) ? Number(bar.high) : null,
    low: finite(bar.low) ? Number(bar.low) : null,
    close: finite(bar.close) ? Number(bar.close) : null,
    adjustedClose: finite(bar.adjustedClose) ? Number(bar.adjustedClose) : null,
    volume: finite(bar.volume) ? Number(bar.volume) : null
  })).filter((bar) => validDate(bar.date) && bar.close > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const bar of bars) {
    if (seen.has(bar.date)) throw new Error('Dubbele handelsdag in historie');
    seen.add(bar.date);
  }
  if (!bars.length || bars.length !== document.coverage?.records) throw new Error('Historiedekking is niet consistent');
  if (bars[0].date !== document.coverage.firstDate || bars.at(-1).date !== document.coverage.lastDate) throw new Error('Historieperiode is niet consistent');
  return bars;
}

// Compare only a demonstrated IEEE-754 float32 representation difference.
// This does not round prices or tolerate a monetary/volume discrepancy.
export function sameSourcePrice(a,b) {
  if(a===b)return true;
  if(!Number.isFinite(a)||!Number.isFinite(b))return false;
  const fa=Math.fround(a),fb=Math.fround(b);
  return Number.isFinite(fa)&&fa===fb&&(a===fa||b===fb);
}
const sourceFields=['date','open','high','low','close','volume'];
const exactSourceBar=(a,b)=>a===null||b===null?a===b:sourceFields.every(k=>a?.[k]===b?.[k]);
function reviewedSourceBar(review,identity,old,incoming) {
  const instrument=review?.instrument,source=review?.source;
  if(!identity||instrument?.isin!==identity.isin||instrument.mic!==identity.mic||instrument.symbol!==identity.symbol||review.priceBasis!=='UNADJUSTED'||source?.provider!=='euronext-live'||source.adjusted!=='N'||source.sourceUrl!==`https://live.euronext.com/en/ajax/getHistoricalPricePopup/${identity.isin}-${identity.mic}`||!/^[a-f0-9]{64}$/.test(source.officialBarsSha256||''))throw Error('Bronbeoordeling heeft geen geldige instrumentidentiteit');
  const proof=review.resolutions?.find(r=>r.date===incoming.date);
  if(!proof)return null;
  if(!exactSourceBar(proof.base,old||null)||!exactSourceBar(proof.incoming,incoming))throw Error('Bronwaarneming wijkt af van de vastgelegde beoordeling op '+incoming.date);
  const b=proof.official;
  if(b?.date!==incoming.date||!validDate(b.date)||![b.open,b.high,b.low,b.close,b.volume].every(n=>Number.isFinite(n)&&n>0)||!Number.isSafeInteger(b.volume)||b.high<Math.max(b.open,b.close)||b.low>Math.min(b.open,b.close)||b.high<b.low)throw Error('Officiële ongecorrigeerde bronregel ongeldig');
  if(proof.selection==='PRESERVE_BASE'){
    if(!old||!['open','high','low','close'].every(k=>sameSourcePrice(old[k],b[k]))||old.volume!==b.volume)throw Error('Basisregel is niet door de officiële bron bevestigd');
    return old;
  }
  if(proof.selection!=='OFFICIAL_UNADJUSTED')throw Error('Onbekende bronkeuze');
  return {...b};
}
export function mergeChartHistoryBars(base,tail,{identity,review,onResolution}={}) {
  const byDate=new Map(base.map(bar=>[bar.date,bar]));
  for(const bar of tail){
    const old=byDate.get(bar.date);
    const reviewed=review?reviewedSourceBar(review,identity,old,bar):null;
    if(reviewed){byDate.set(bar.date,reviewed);onResolution?.(bar.date);continue;}
    if(old&&(['open','high','low','close'].some(k=>!sameSourcePrice(old[k],bar[k]))||old.volume!==bar.volume))throw Error('Historische bronnen spreken elkaar tegen op '+bar.date);
    if(!old)byDate.set(bar.date,bar);
  }
  return [...byDate.values()].sort((a,b)=>a.date.localeCompare(b.date));
}

export function periodStartDate(lastDate, period) {
  if (!(period in PERIODS) || period === 'MAX') return null;
  const d=new Date(lastDate+'T00:00:00Z');
  if(Number.isNaN(d.getTime()))throw new Error('Ongeldige laatste koersdatum');
  const originalDay=d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth()-PERIODS[period]);
  const month=d.getUTCMonth();
  d.setUTCMonth(month+1);
  d.setUTCDate(0);
  d.setUTCDate(Math.min(originalDay,d.getUTCDate()));
  return d.toISOString().slice(0,10);
}

export function filterPeriod(bars, period) {
  if (!(period in PERIODS) || period === 'MAX') return bars;
  const threshold = periodStartDate(bars.at(-1).date,period);
  return bars.filter((bar) => bar.date >= threshold);
}

export function downsampleSeries(bars, maximum = 900) {
  if (bars.length <= maximum) return bars;
  const result = [bars[0]];
  const bucketCount = Math.max(1, Math.floor((maximum - 2) / 2));
  const width = (bars.length - 2) / bucketCount;
  for (let bucket = 0; bucket < bucketCount; bucket += 1) {
    const start = 1 + Math.floor(bucket * width);
    const end = Math.min(bars.length - 1, 1 + Math.floor((bucket + 1) * width));
    const slice = bars.slice(start, Math.max(start + 1, end));
    let low = slice[0];
    let high = slice[0];
    for (const bar of slice) {
      if (bar.close < low.close) low = bar;
      if (bar.close > high.close) high = bar;
    }
    if (low.date < high.date) result.push(low, high);
    else if (low.date > high.date) result.push(high, low);
    else result.push(low);
  }
  result.push(bars.at(-1));
  return result.filter((bar, index, items) => index === 0 || bar.date !== items[index - 1].date);
}

export function buildChartModel(bars, period = 'MAX', width = 900, height = 310) {
  const filtered = filterPeriod(bars, period);
  const plotted = downsampleSeries(filtered);
  const pad = { left: 64, right: 18, top: 18, bottom: 34 };
  const values = filtered.map((bar) => bar.close);
  const dataMinimum = Math.min(...values);
  const dataMaximum = Math.max(...values);
  const margin = Math.max((dataMaximum - dataMinimum) * 0.09, dataMaximum * 0.01, 0.01);
  const minimum = dataMinimum >= 0 ? Math.max(0, dataMinimum - margin) : dataMinimum - margin;
  const maximum = dataMaximum + margin;
  const firstTime = Date.parse(`${filtered[0].date}T00:00:00Z`);
  const lastTime = Date.parse(`${filtered.at(-1).date}T00:00:00Z`);
  const timeSpan = Math.max(lastTime - firstTime, DAY);
  const drawingWidth = width - pad.left - pad.right;
  const x = (date) => pad.left + (firstTime === lastTime ? drawingWidth / 2 :
    ((Date.parse(`${date}T00:00:00Z`) - firstTime) / timeSpan) * drawingWidth);
  const y = (value) => pad.top + ((maximum - value) / Math.max(maximum - minimum, 0.01)) * (height - pad.top - pad.bottom);
  return {
    filtered, plotted, pad, width, height, dataMinimum, dataMaximum, minimum, maximum, firstTime, lastTime,
    path: plotted.map((bar, index) => `${index ? 'L' : 'M'}${x(bar.date).toFixed(2)} ${y(bar.close).toFixed(2)}`).join(' '),
    x, y
  };
}

function svgElement(name, attributes = {}) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
  return node;
}

function nearestBar(bars, targetTime) {
  let low = 0;
  let high = bars.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (Date.parse(`${bars[middle].date}T00:00:00Z`) < targetTime) low = middle + 1;
    else high = middle;
  }
  if (low > 0) {
    const before = Date.parse(`${bars[low - 1].date}T00:00:00Z`);
    const after = Date.parse(`${bars[low].date}T00:00:00Z`);
    if (Math.abs(before - targetTime) < Math.abs(after - targetTime)) return bars[low - 1];
  }
  return bars[low];
}

export function renderHistoryChart(container, bars, options = {}) {
  const currency = options.currency || 'EUR';
  let period = 'MAX';
  container.replaceChildren();
  container.className = 'chart-content';

  const periods = document.createElement('div');
  periods.className = 'periods';
  periods.setAttribute('role', 'group');
  periods.setAttribute('aria-label', 'Grafiekperiode');
  Object.keys(PERIODS).forEach((label) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.period = label;
    button.className = label === period ? 'selected' : '';
    periods.append(button);
  });

  const shell = document.createElement('div');
  shell.className = 'chart-shell';
  const svg = svgElement('svg', { viewBox: '0 0 900 310', 'aria-label': 'Historisch koersverloop op basis van slotkoersen', preserveAspectRatio: 'none' });
  const info = document.createElement('div');
  info.className = 'chart-hover';
  const stats = document.createElement('div');
  stats.className = 'chart-stats';
  container.append(periods, shell, info, stats);
  shell.append(svg);

  const crosshair = svgElement('line', { class: 'chart-crosshair', hidden: 'true' });
  const point = svgElement('circle', { r: 5, class: 'chart-point', hidden: 'true' });
  const overlay = svgElement('rect', {
    class: 'chart-overlay', tabindex: '0', role: 'slider',
    'aria-label': 'Handelsdag selecteren', 'aria-valuemin': '1',
  });
  let model, selectedIndex, activePointer = null;

  function show(bar, selection = 'selected') {
    selectedIndex = model.filtered.indexOf(bar);
    const pointX = model.x(bar.date);
    crosshair.removeAttribute('hidden');
    point.removeAttribute('hidden');
    crosshair.setAttribute('x1', pointX);
    crosshair.setAttribute('x2', pointX);
    point.setAttribute('cx', pointX);
    point.setAttribute('cy', model.y(bar.close));
    const label = document.createElement('strong');
    label.textContent = selection === 'latest' ? 'Laatste handelsdag' : 'Geselecteerde handelsdag';
    const values = document.createElement('span');
    values.textContent = `${shortDate(bar.date)} · slot ${money(bar.close, currency)}${bar.open !== null ? ` · open ${money(bar.open, currency)}` : ''}${bar.high !== null && bar.low !== null ? ` · hoog ${money(bar.high, currency)} · laag ${money(bar.low, currency)}` : ''}`;
    info.replaceChildren(label, values);
    overlay.setAttribute('aria-valuenow', String(selectedIndex + 1));
    overlay.setAttribute('aria-valuetext', values.textContent);
    container.dataset.selectedDate = bar.date;
    container.dataset.selection = selection;
  }

  function locate(clientX) {
    const rectangle = svg.getBoundingClientRect();
    const left = rectangle.left + (model.pad.left / model.width) * rectangle.width;
    const usable = ((model.width - model.pad.left - model.pad.right) / model.width) * rectangle.width;
    const ratio = Math.max(0, Math.min(1, (clientX - left) / usable));
    return nearestBar(model.filtered, model.firstTime + ratio * (model.lastTime - model.firstTime));
  }

  overlay.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' || activePointer === event.pointerId) show(locate(event.clientX));
  });
  overlay.addEventListener('pointerdown', event => {
    activePointer = event.pointerId;
    if (event.pointerType !== 'mouse') overlay.setPointerCapture?.(event.pointerId);
    show(locate(event.clientX));
  });
  overlay.addEventListener('click', event => show(locate(event.clientX)));
  const finishPointer = event => { if (activePointer === event.pointerId) activePointer = null; };
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) overlay.addEventListener(event, finishPointer);
  overlay.addEventListener('keydown', event => {
    const last = model.filtered.length - 1;
    const index = { ArrowLeft: selectedIndex - 1, ArrowDown: selectedIndex - 1,
      ArrowRight: selectedIndex + 1, ArrowUp: selectedIndex + 1, Home: 0, End: last }[event.key];
    if (index === undefined) return;
    event.preventDefault();
    show(model.filtered[Math.max(0, Math.min(last, index))]);
  });

  const draw = () => {
    model = buildChartModel(bars, period);
    svg.replaceChildren();
    const bottom = model.height - model.pad.bottom;
    for (let index = 0; index < 5; index += 1) {
      const value = model.minimum + ((model.maximum - model.minimum) * index / 4);
      const lineY = model.y(value);
      svg.append(svgElement('line', { x1: model.pad.left, y1: lineY, x2: model.width - model.pad.right, y2: lineY, class: 'chart-gridline' }));
      const label = svgElement('text', { x: model.pad.left - 9, y: lineY + 4, 'text-anchor': 'end', class: 'chart-axis-label' });
      label.textContent = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 }).format(value);
      svg.append(label);
    }
    const first = model.filtered[0], last = model.filtered.at(-1);
    if (model.filtered.length > 1) {
      svg.append(
        svgElement('path', { d: `${model.path} L ${model.x(last.date).toFixed(2)} ${bottom} L ${model.x(first.date).toFixed(2)} ${bottom} Z`, class: 'chart-area' }),
        svgElement('path', { d: model.path, class: 'chart-line' }),
      );
    }
    const labels = new Map([[first, 'start'], [last, 'end']]);
    if (model.filtered.length === 1) labels.set(first, 'middle');
    if (model.filtered.length > 2) labels.set(model.filtered[Math.floor((model.filtered.length - 1) / 2)], 'middle');
    for (const [bar, anchor] of labels) {
      const label = svgElement('text', { x: model.x(bar.date), y: model.height - 9, 'text-anchor': anchor, class: 'chart-axis-label chart-date-label' });
      label.textContent = shortDate(bar.date);
      svg.append(label);
    }
    crosshair.setAttribute('y1', model.pad.top);
    crosshair.setAttribute('y2', bottom);
    overlay.setAttribute('x', model.pad.left);
    overlay.setAttribute('y', model.pad.top);
    overlay.setAttribute('width', model.width - model.pad.left - model.pad.right);
    overlay.setAttribute('height', bottom - model.pad.top);
    overlay.setAttribute('aria-valuemax', String(model.filtered.length));
    svg.append(crosshair, point, overlay);
    show(last, 'latest');
    stats.textContent = first === last ? `1 handelsdag · ${shortDate(first.date)} · slotkoers` :
      `${model.filtered.length.toLocaleString('nl-NL')} handelsdagen · ${shortDate(first.date)} t/m ${shortDate(last.date)} · slotkoers`;
    container.dataset.period = period;
    container.dataset.points = String(model.filtered.length);
    container.dataset.axisMinimum = String(model.minimum);
    container.dataset.axisMaximum = String(model.maximum);
  };

  periods.addEventListener('click', (event) => {
    const button = event.target.closest('[data-period]');
    if (!button) return;
    period = button.dataset.period;
    periods.querySelectorAll('button').forEach((item) => item.classList.toggle('selected', item === button));
    draw();
  });
  draw();
}
