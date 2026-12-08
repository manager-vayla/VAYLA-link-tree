const endpoint = 'https://api.coingecko.com/api/v3/simple/price?ids=vayla&vs_currencies=usd&include_24hr_vol=true&include_24hr_change=true&include_market_cap=true&include_last_updated_at=true';
const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumSignificantDigits: 5 });
const compact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 2 });
const stats = document.querySelectorAll('[data-stat]');
const updated = document.querySelector('[data-updated]');
const status = document.querySelector('[data-status-label]');

async function refresh() {
  let quote;
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`CoinGecko HTTP ${response.status}`);
    const data = (await response.json()).vayla;
    const age = Date.now() - data?.last_updated_at * 1000;
    if (Number.isFinite(data?.usd) && data.usd > 0 && age >= -60000 && age <= 900000) {
      quote = data;
    }
  } catch {
    // A missing or stale quote leaves the market fields unavailable.
  }

  const change = quote?.usd_24h_change;
  const values = {
    price: quote ? price.format(quote.usd) : '\u2014',
    change: Number.isFinite(change) ? `${change >= 0 ? '+' : ''}${change.toFixed(2)}%` : '\u2014',
    mcap: quote?.usd_market_cap > 0 ? compact.format(quote.usd_market_cap) : 'Unavailable',
    vol: Number.isFinite(quote?.usd_24h_vol) && quote.usd_24h_vol >= 0 ? compact.format(quote.usd_24h_vol) : '\u2014',
  };
  stats.forEach((element) => {
    element.textContent = values[element.dataset.stat];
    if (element.dataset.stat === 'change') element.classList.toggle('is-down', change < 0);
  });
  if (quote) {
    const time = new Date(quote.last_updated_at * 1000).toISOString();
    updated.dateTime = time;
    updated.textContent = `${time.slice(11, 16)} UTC`;
  } else {
    updated.removeAttribute('datetime');
    updated.textContent = '';
  }
  status.textContent = quote ? 'CURRENT' : 'UNAVAILABLE';
  status.parentElement.dataset.mode = quote ? 'live' : 'offline';
}

refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 60000);
