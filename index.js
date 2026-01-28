


const appState = {
  selectedCountryCode: 'EG',
  selectedCountryName: 'Egypt',
  selectedCity: 'Cairo',
  selectedYear: '2026',
  lat: 30.0444,   // Cairo default
  lon: 31.2357,
  currencyRates: null,
};

function updateSelection(code, name, city, year) {
  appState.selectedCountryCode = code;
  appState.selectedCountryName = name;
  appState.selectedCity = city;
  appState.selectedYear = year;
}


const els = {
  navItems: document.querySelectorAll('.nav-item[data-view]'),
  views: document.querySelectorAll('.view'),
  pageTitle: document.getElementById('page-title'),
  pageSubtitle: document.getElementById('page-subtitle'),
  globalCountry: document.getElementById('global-country'),
  globalCity: document.getElementById('global-city'),
  globalYear: document.getElementById('global-year'),
  exploreBtn: document.getElementById('global-search-btn'),
  selectedFlag: document.getElementById('selected-country-flag'),
  selectedCountryName: document.getElementById('selected-country-name'),
  selectedCityName: document.getElementById('selected-city-name'),
  plansCount: document.getElementById('plans-count'),
  holidaysContent: document.getElementById('holidays-content'),
  lwContent: document.getElementById('lw-content'),
  weatherContent: document.getElementById('weather-content'),
  eventsContent: document.getElementById('events-content'),
  currencyFrom: document.getElementById('currency-from'),
  currencyTo: document.getElementById('currency-to'),
  currencyAmount: document.getElementById('currency-amount'),
  currencyResult: document.getElementById('currency-result'),
  sunTimesContent: document.getElementById('sun-times-content'),
  plansContent: document.getElementById('plans-content'),
  clearAllPlansBtn: document.getElementById('clear-all-plans-btn'),
  loadingOverlay: document.getElementById('loading-overlay'),
};


function showView(viewId) {
  els.views.forEach(v => v.classList.remove('active'));
  document.getElementById(`${viewId}-view`)?.classList.add('active');

  const titles = {
    dashboard: { t: 'Dashboard', s: 'Welcome back! Ready to plan your next adventure?' },
    holidays: { t: 'Public Holidays', s: 'Plan around official days off' },
    events: { t: 'Upcoming Events', s: 'Concerts, sports & more' },
    weather: { t: 'Weather Forecast', s: '7-day outlook' },
    'long-weekends': { t: 'Long Weekends', s: 'Mini-vacation opportunities' },
    currency: { t: 'Currency Converter', s: 'Live rates for travel budgeting' },
    'sun-times': { t: 'Sunrise & Sunset', s: 'Golden hour planner' },
    'my-plans': { t: 'My Saved Plans', s: 'Your personal travel collection' }
  };
  if (titles[viewId]) {
    els.pageTitle.textContent = titles[viewId].t;
    els.pageSubtitle.textContent = titles[viewId].s;
  }

  if (viewId === 'holidays') loadHolidays();
  if (viewId === 'long-weekends') loadLongWeekends();
  if (viewId === 'weather') loadWeather();
  if (viewId === 'events') loadEvents();
  if (viewId === 'currency') loadCurrencyRates();
  if (viewId === 'sun-times') loadSunTimes();
  if (viewId === 'my-plans') loadMyPlans();
}

function showLoading(show = true) {
  els.loadingOverlay.classList.toggle('hidden', !show);
}

function getPlans() {
  return JSON.parse(localStorage.getItem('wanderlust_plans') || '{}');
}

function saveItem(type, item) {
  let plans = getPlans();
  const key = `${appState.selectedCountryCode}_${appState.selectedYear}`;
  if (!plans[key]) plans[key] = { holidays: [], events: [], longWeekends: [] };
  const arr = plans[key][type] || [];
  if (!arr.some(i => i.date === item.date)) {
    arr.push({ ...item, savedAt: new Date().toISOString() });
    plans[key][type] = arr;
    localStorage.setItem('wanderlust_plans', JSON.stringify(plans));
  }
  updatePlansCount();
}

function deleteItem(type, date) {
  let plans = getPlans();
  const key = `${appState.selectedCountryCode}_${appState.selectedYear}`;
  if (plans[key] && plans[key][type]) {
    plans[key][type] = plans[key][type].filter(i => i.date !== date);
    localStorage.setItem('wanderlust_plans', JSON.stringify(plans));
  }
  updatePlansCount();
  if (document.querySelector('.nav-item.active').dataset.view === 'my-plans') {
    loadMyPlans();
  }
}

function updatePlansCount() {
  let total = 0;
  Object.values(getPlans()).forEach(g => {
    total += (g.holidays?.length || 0) + (g.events?.length || 0) + (g.longWeekends?.length || 0);
  });
  els.plansCount.textContent = total;
  els.plansCount.classList.toggle('hidden', total === 0);
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return {
    day: d.getDate(),
    month: d.toLocaleString('default', { month: 'short' }),
    weekday: d.toLocaleString('default', { weekday: 'long' })
  };
}



async function populateCountries() {
  try {
    const res = await fetch('https://date.nager.at/api/v3/AvailableCountries');
    const countries = await res.json();
    els.globalCountry.innerHTML = '<option value="">Select Country</option>';
    countries.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.countryCode;
      opt.textContent = c.name;
      if (c.countryCode === appState.selectedCountryCode) opt.selected = true;
      els.globalCountry.appendChild(opt);
    });
  } catch (e) {
    console.error(e);
  }
}

async function loadCountryInfo(code) {
  try {
    const res = await fetch(`https://restcountries.com/v3.1/alpha/${code}`);
    const [data] = await res.json();
    els.selectedFlag.src = `https://flagcdn.com/w80/${code.toLowerCase()}.png`;
    els.selectedCountryName.textContent = data.name.common;
    els.selectedCityName.textContent = `• ${appState.selectedCity}`;

    // Update dashboard country info (partial)
    const info = document.querySelector('#dashboard-country-info');
    if (info) {
      info.querySelector('h3').textContent = data.name.common;
      info.querySelector('.official-name').textContent = data.name.official;
      info.querySelector('.dashboard-country-flag').src = data.flags.png;
      // يمكن إكمال باقي الحقول (population, currencies...)
    }

    if (data.capitalInfo?.latlng) {
      appState.lat = data.capitalInfo.latlng[0];
      appState.lon = data.capitalInfo.latlng[1];
    }
  } catch (e) {
    console.error(e);
  }
}

async function loadHolidays() {
  if (!appState.selectedCountryCode) return els.holidaysContent.innerHTML = '<p class="no-data">اختر بلد أولاً</p>';
  els.holidaysContent.innerHTML = '<p class="loading">جاري التحميل...</p>';

  try {
    const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${appState.selectedYear}/${appState.selectedCountryCode}`);
    const data = await res.json();
    els.holidaysContent.innerHTML = '';
    data.forEach(h => {
      const { day, month, weekday } = formatDate(h.date);
      const card = `
        <div class="holiday-card">
          <div class="holiday-card-header">
            <div class="holiday-date-box"><span class="day">${day}</span><span class="month">${month}</span></div>
            <button class="holiday-action-btn save-btn" data-type="holidays" data-date="${h.date}" data-name="${h.name}">
              <i class="fa-regular fa-heart"></i>
            </button>
          </div>
          <h3>${h.name}</h3>
          <p class="holiday-name">${h.localName || h.name}</p>
          <div class="holiday-card-footer">
            <span class="holiday-day-badge"><i class="fa-regular fa-calendar"></i> ${weekday}</span>
            <span class="holiday-type-badge">Public</span>
          </div>
        </div>`;
      els.holidaysContent.insertAdjacentHTML('beforeend', card);
    });
  } catch (e) {
    els.holidaysContent.innerHTML = '<p>خطأ في التحميل</p>';
  }
}

async function loadLongWeekends() {
  if (!appState.selectedCountryCode) return els.lwContent.innerHTML = '<p class="no-data">اختر بلد أولاً</p>';
  els.lwContent.innerHTML = '<p class="loading">جاري التحميل...</p>';

  try {
    const res = await fetch(`https://date.nager.at/api/v3/LongWeekend/${appState.selectedYear}/${appState.selectedCountryCode}`);
    const data = await res.json();
    els.lwContent.innerHTML = '';
    data.forEach(lw => {
      const start = new Date(lw.startDate);
      const end = new Date(lw.endDate);
      const days = lw.dayCount;
      const card = `
        <div class="lw-card">
          <div class="lw-card-header">
            <span class="lw-badge"><i class="fa-solid fa-calendar-days"></i> ${days} Days</span>
            <button class="holiday-action-btn save-btn" data-type="longWeekends" data-date="${lw.startDate}" data-name="Long Weekend ${lw.startDate}">
              <i class="fa-regular fa-heart"></i>
            </button>
          </div>
          <h3>Long Weekend</h3>
          <div class="lw-dates"><i class="fa-regular fa-calendar"></i> ${start.toDateString()} - ${end.toDateString()}</div>
          <div class="lw-days-visual">
            <!-- يمكن رسم أيام بسيطة هنا إذا أردت -->
          </div>
        </div>`;
      els.lwContent.insertAdjacentHTML('beforeend', card);
    });
  } catch (e) {
    els.lwContent.innerHTML = '<p>خطأ أو لا يوجد long weekends</p>';
  }
}

async function loadWeather() {
  if (!appState.lat || !appState.lon) return els.weatherContent.innerHTML = '<p class="no-data">اختر مدينة/بلد</p>';
  els.weatherContent.innerHTML = '<p class="loading">جاري التحميل...</p>';

  try {
    const params = `latitude=${appState.lat}&longitude=${appState.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto`;
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
    const data = await res.json();

   
    const current = data.current;
    const daily = data.daily;
    let html = `
      <div class="weather-hero-card">
        <div class="weather-hero-temp">${Math.round(current.temperature_2m)}°C</div>
        <div>Humidity: ${current.relative_humidity_2m}% | Wind: ${current.wind_speed_10m} km/h</div>
      </div>
      <div class="forecast-list">`;
    for (let i = 0; i < 7; i++) {
      html += `
        <div class="forecast-day">
          <div>${new Date(daily.time[i]).toLocaleDateString('en', {weekday:'short'})}</div>
          <div>Max: ${Math.round(daily.temperature_2m_max[i])}° | Min: ${Math.round(daily.temperature_2m_min[i])}°</div>
          <div>Sunrise: ${new Date(daily.sunrise[i]).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</div>
        </div>`;
    }
    html += '</div>';
    els.weatherContent.innerHTML = html;
  } catch (e) {
    els.weatherContent.innerHTML = '<p>خطأ في الطقس</p>';
  }
}

function loadEvents() {
  // Mock لأن Ticketmaster يحتاج API key
  els.eventsContent.innerHTML = '';
  const mockEvents = [
    { name: 'Jazz Night Live', date: 'Feb 15, 2026', venue: 'Cairo Opera House', img: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=200&fit=crop' },
    { name: 'Football Match', date: 'Feb 22, 2026', venue: 'Cairo Stadium', img: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=400&h=200&fit=crop' },
  ];
  mockEvents.forEach(ev => {
    const card = `
      <div class="event-card">
        <div class="event-card-image"><img src="${ev.img}" alt="${ev.name}"></div>
        <div class="event-card-body">
          <h3>${ev.name}</h3>
          <div>${ev.date} at ${ev.venue}</div>
          <button class="btn-event save-btn" data-type="events" data-date="${ev.date}" data-name="${ev.name}">
            <i class="fa-regular fa-heart"></i> Save
          </button>
        </div>
      </div>`;
    els.eventsContent.insertAdjacentHTML('beforeend', card);
  });
}

async function loadCurrencyRates() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    appState.currencyRates = await res.json();
    const rates = appState.currencyRates.rates;

    [els.currencyFrom, els.currencyTo].forEach(sel => {
      sel.innerHTML = '';
      Object.keys(rates).forEach(code => {
        const opt = document.createElement('option');
        opt.value = code;
        opt.textContent = `${code}`;
        if (code === 'USD') opt.selected = sel === els.currencyFrom;
        if (code === 'EGP') opt.selected = sel === els.currencyTo;
        sel.appendChild(opt);
      });
    });

    convertCurrency(); // initial
  } catch (e) {
    els.currencyResult.innerHTML = '<p>خطأ في أسعار العملات</p>';
  }
}

function convertCurrency() {
  if (!appState.currencyRates) return;
  const amount = parseFloat(els.currencyAmount.value) || 0;
  const from = els.currencyFrom.value;
  const to = els.currencyTo.value;
  const rate = appState.currencyRates.rates[to] / appState.currencyRates.rates[from];
  const result = (amount * rate).toFixed(2);
  els.currencyResult.querySelector('.conversion-from .amount').textContent = amount.toFixed(2);
  els.currencyResult.querySelector('.conversion-from .currency-code').textContent = from;
  els.currencyResult.querySelector('.conversion-to .amount').textContent = result;
  els.currencyResult.querySelector('.conversion-to .currency-code').textContent = to;
  els.currencyResult.querySelector('.exchange-rate-info p').textContent = `1 ${from} = ${(rate).toFixed(4)} ${to}`;
}

async function loadSunTimes() {
  if (!appState.lat || !appState.lon) return els.sunTimesContent.innerHTML = '<p class="no-data">اختر مدينة</p>';
  const today = new Date().toISOString().split('T')[0];
  try {
    const res = await fetch(`https://api.sunrise-sunset.org/json?lat=${appState.lat}&lng=${appState.lon}&date=${today}&formatted=0`);
    const { results } = await res.json();
    
    let html = `
      <div>Sunrise: ${new Date(results.sunrise).toLocaleTimeString()}</div>
      <div>Sunset: ${new Date(results.sunset).toLocaleTimeString()}</div>
      <div>Day Length: ${results.day_length}</div>`;
    els.sunTimesContent.innerHTML = html;
  } catch (e) {
    els.sunTimesContent.innerHTML = '<p>خطأ</p>';
  }
}

function loadMyPlans() {
  const plans = getPlans();
  const key = `${appState.selectedCountryCode}_${appState.selectedYear}`;
  const group = plans[key] || { holidays: [], events: [], longWeekends: [] };

  els.plansContent.innerHTML = '';
  if (Object.values(group).every(arr => arr.length === 0)) {
    els.plansContent.innerHTML = '<div class="empty-state"><h3>No Saved Plans Yet</h3><p>Start saving!</p></div>';
    return;
  }

  ['holidays', 'events', 'longWeekends'].forEach(type => {
    group[type].forEach(item => {
      const card = `
        <div class="plan-card">
          <h4>${item.name || 'Item'} (${type})</h4>
          <p>Date: ${item.date}</p>
          <button class="delete-btn" data-type="${type}" data-date="${item.date}">Delete</button>
        </div>`;
      els.plansContent.insertAdjacentHTML('beforeend', card);
    });
  });
}


document.addEventListener('DOMContentLoaded', () => {
  populateCountries();
  loadCountryInfo('EG');
  updatePlansCount();
  showView('dashboard');

  els.exploreBtn.addEventListener('click', () => {
    const code = els.globalCountry.value;
    if (!code) return alert('اختر بلد');
    const name = els.globalCountry.options[els.globalCountry.selectedIndex].text;
    const city = els.globalCity.value || 'Capital';
    const year = els.globalYear.value;
    updateSelection(code, name, city, year);
    loadCountryInfo(code);
    const activeView = document.querySelector('.nav-item.active')?.dataset.view;
    if (activeView && activeView !== 'dashboard') showView(activeView);
  });

  // Navigation
  els.navItems.forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      els.navItems.forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      showView(item.dataset.view);
    });
  });

  // Save / Delete delegation
  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('.save-btn')) {
      const btn = t.closest('button');
      const type = btn.dataset.type;
      const date = btn.dataset.date;
      const name = btn.dataset.name || 'Item';
      saveItem(type, { date, name });
      btn.querySelector('i')?.classList.replace('fa-regular', 'fa-solid');
      btn.querySelector('i')?.classList.add('text-red-500');
    }
    if (t.closest('.delete-btn')) {
      const btn = t.closest('button');
      deleteItem(btn.dataset.type, btn.dataset.date);
    }
  });

  // Currency events
  els.currencyAmount.addEventListener('input', convertCurrency);
  els.currencyFrom.addEventListener('change', convertCurrency);
  els.currencyTo.addEventListener('change', convertCurrency);
  document.getElementById('swap-currencies-btn')?.addEventListener('click', () => {
    [els.currencyFrom.value, els.currencyTo.value] = [els.currencyTo.value, els.currencyFrom.value];
    convertCurrency();
  });

  // Clear all plans
  els.clearAllPlansBtn?.addEventListener('click', () => {
    if (confirm('Clear all saved plans?')) {
      localStorage.removeItem('wanderlust_plans');
      updatePlansCount();
      loadMyPlans();
    }
  });
});