const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const clearBtn = document.getElementById("clearBtn");
const result = document.getElementById("result");
const themeToggleBtn = document.getElementById("themeToggleBtn");

// ============= TEMA SCURO/CHIARO =============

function initTheme() {
  // Controlla se esiste una preferenza salvata in localStorage
  const savedTheme = localStorage.getItem("appTheme");
  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

  // Determina il tema iniziale
  let isDark = savedTheme ? savedTheme === "dark" : systemPrefersDark;

  // Applica il tema
  applyTheme(isDark);
}

function applyTheme(isDark) {
  const body = document.documentElement;

  if (isDark) {
    document.body.classList.remove("light-mode");
    document.body.classList.add("dark-mode");
    themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    themeToggleBtn.title = "Attiva tema chiaro";
    localStorage.setItem("appTheme", "dark");
  } else {
    document.body.classList.remove("dark-mode");
    document.body.classList.add("light-mode");
    themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
    themeToggleBtn.title = "Attiva tema scuro";
    localStorage.setItem("appTheme", "light");
  }
}

function toggleTheme() {
  const currentTheme = localStorage.getItem("appTheme");
  const isDark = currentTheme === "dark";
  applyTheme(!isDark);
}

// Aggiungi evento al bottone toggle
themeToggleBtn.addEventListener("click", toggleTheme);

// Inizializza il tema al caricamento della pagina
initTheme();

// Ascolta i cambiamenti nelle preferenze di sistema
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
  if (!localStorage.getItem("appTheme")) {
    // Solo se l'utente non ha una preferenza salvata
    applyTheme(e.matches);
  }
});

// ============= CITTÀ RECENTI =============

function loadRecentCities() {
  const stored = localStorage.getItem("recentCities");
  return stored ? JSON.parse(stored) : [];
}

function saveRecentCity(cityName) {
  let recentCities = loadRecentCities();

  // Rimuovi duplicati (case-insensitive)
  recentCities = recentCities.filter(
    (city) => city.toLowerCase() !== cityName.toLowerCase()
  );

  // Aggiungi la nuova città all'inizio
  recentCities.unshift(cityName);

  // Mantieni solo le ultime 5
  recentCities = recentCities.slice(0, 5);

  // Salva in localStorage
  localStorage.setItem("recentCities", JSON.stringify(recentCities));

  // Aggiorna la visualizzazione
  displayRecentCities();
}

function displayRecentCities() {
  const recentCities = loadRecentCities();
  const container = document.getElementById("recentCitiesContainer");
  const list = document.getElementById("recentCitiesList");

  list.innerHTML = "";

  if (recentCities.length === 0) {
    container.style.display = "none";
    return;
  }

  container.style.display = "block";

  recentCities.forEach((city) => {
    const button = document.createElement("button");
    button.className = "recent-city-item";
    button.textContent = city;
    button.type = "button";
    button.addEventListener("click", () => {
      cityInput.value = city;
      searchWeather();
    });
    list.appendChild(button);
  });
}

// Carica città recenti al caricamento
displayRecentCities();

// ============= METEO =============



function getWeatherDescription(weatherCode) {
  const weatherDescriptions = {
    0: "Sereno",
    1: "Prevalentemente sereno",
    2: "Parzialmente nuvoloso",
    3: "Coperto",
    45: "Nebbia",
    48: "Nebbia con brina",
    51: "Pioviggine leggera",
    53: "Pioviggine moderata",
    55: "Pioviggine intensa",
    56: "Pioviggine gelata leggera",
    57: "Pioviggine gelata intensa",
    61: "Pioggia debole",
    63: "Pioggia moderata",
    65: "Pioggia forte",
    66: "Pioggia gelata leggera",
    67: "Pioggia gelata forte",
    71: "Neve debole",
    73: "Neve moderata",
    75: "Neve intensa",
    77: "Granelli di neve",
    80: "Rovesci deboli",
    81: "Rovesci moderati",
    82: "Rovesci intensi",
    85: "Rovesci di neve deboli",
    86: "Rovesci di neve forti",
    95: "Temporale",
    96: "Temporale con grandine leggera",
    99: "Temporale con grandine forte"
  };

  return weatherDescriptions[weatherCode] || "Condizione meteo non disponibile";
}

function getWeatherIcon(weatherCode) {
  const weatherIcons = {
    0: "fa-sun",
    1: "fa-sun",
    2: "fa-cloud-sun",
    3: "fa-cloud",
    45: "fa-smog",
    48: "fa-smog",
    51: "fa-cloud-rain",
    53: "fa-cloud-rain",
    55: "fa-cloud-rain",
    56: "fa-cloud-rain",
    57: "fa-cloud-rain",
    61: "fa-cloud-rain",
    63: "fa-cloud-rain",
    65: "fa-cloud-rain",
    66: "fa-cloud-rain",
    67: "fa-cloud-rain",
    71: "fa-snowflake",
    73: "fa-snowflake",
    75: "fa-snowflake",
    77: "fa-snowflake",
    80: "fa-cloud-rain",
    81: "fa-cloud-rain",
    82: "fa-cloud-bolt",
    85: "fa-snowflake",
    86: "fa-snowflake",
    95: "fa-cloud-bolt",
    96: "fa-cloud-bolt",
    99: "fa-cloud-bolt"
  };

  return weatherIcons[weatherCode] || "fa-thermometer";
}

async function getCoordinates(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=10&language=it&format=json`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Errore durante la ricerca della città.");
  }

  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error("Città non trovata.");
  }

  // Filtra i risultati preferendo l'Italia (country_code == 'IT')
  let result = data.results.find(location => location.country_code === 'IT');
  
  // Se non trova risultati italiani, prende il primo risultato
  if (!result) {
    result = data.results[0];
  }

  return result;
}

async function getWeather(latitude, longitude) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,wind_speed_10m,weather_code,relative_humidity_2m&hourly=temperature_2m,weather_code&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,weather_code&timezone=auto`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Errore durante il recupero dei dati meteo.");
  }

  const data = await response.json();

  if (!data.current) {
    throw new Error("Dati meteo non disponibili.");
  }

  return data;
}

async function searchWeather() {
  const city = cityInput.value.trim();

  if (city === "") {
    result.innerHTML = `<p class="error-text">Per favore, inserisci una città.</p>`;
    return;
  }

  result.innerHTML = `<p class="loading-text">Caricamento dati meteo...</p>`;

  try {
    const location = await getCoordinates(city);
    const weatherData = await getWeather(location.latitude, location.longitude);
    const weather = weatherData.current;
    const weatherDescription = getWeatherDescription(weather.weather_code);

    const weatherIcon = getWeatherIcon(weather.weather_code);
    const humidityPercent = Math.round(weather.relative_humidity_2m);
    
    // Genera il forecast orario a partire dall'ora attuale
    const hourlyForecast = generateHourlyForecast(weatherData.hourly, weatherData.timezone);
    const sunriseSunset = getSunriseSunset(weatherData.daily);
    const dailyExtreme = getDailyExtreme(weatherData.daily);
    const moonPhase = getMoonPhase(new Date());
    
    result.innerHTML = `
      <h2>${location.name.toUpperCase()}</h2>
      <p><strong>Temperatura:</strong> ${weather.temperature_2m}°C</p>
      <p><strong>Temperatura Percepita:</strong> ${weather.apparent_temperature}°C</p>
      <p><strong>Vento:</strong> ${weather.wind_speed_10m} km/h</p>
      <p class="weather-description"><i class="fa-solid ${weatherIcon}" aria-hidden="true"></i>${weatherDescription}</p>
      ${hourlyForecast}
      <div class="humidity-section">
        <div class="humidity-header">
          <strong>UMIDITÀ</strong>
          <span class="humidity-value">${humidityPercent}%</span>
        </div>
        <div class="humidity-gauge">
          <div class="humidity-fill" style="width: ${humidityPercent}%"></div>
        </div>
      </div>
      ${dailyExtreme}
      ${sunriseSunset}
      <div class="moon-section">
        <i class="fa-solid fa-moon moon-icon"></i>
        <div class="moon-text">
          <strong>FASE LUNARE</strong>
          <p>${moonPhase}</p>
        </div>
      </div>
    `;
    
    result.classList.remove('animate-expand-out');
    result.classList.add('animate-expand-in');
  } catch (error) {
    result.innerHTML = `<p class="error-text">Errore: ${error.message}</p>`;
    result.classList.remove('animate-expand-out');
    result.classList.add('animate-expand-in');
  }
}

function generateHourlyForecast(hourlyData, timezone) {
  if (!hourlyData || !hourlyData.time || hourlyData.time.length === 0) {
    return "";
  }

  const temperatures = hourlyData.temperature_2m;
  const weatherCodes = hourlyData.weather_code;
  const times = hourlyData.time;

  // Calcola l'ora attuale nel timezone della città
  const now = new Date();
  const firstHourStr = times[0]; // Es: "2026-04-15T00:00"
  const firstHourDate = new Date(firstHourStr);
  
  // Calcola la differenza in ore tra l'ora attuale e il primo dato orario
  const diffMs = now.getTime() - firstHourDate.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  
  // Assicurati che l'indice sia nella range valida
  let startIndex = Math.max(0, diffHours);
  startIndex = Math.min(startIndex, times.length - 1);

  // Prendi i prossimi 24 dati orari a partire dall'ora attuale
  let hourlyHTML = `<div class="hourly-section">
    <div class="hourly-header">
      <strong>PREVISIONE ORARIA (24H)</strong>
    </div>
    <div class="hourly-scroll">`;

  for (let i = startIndex; i < Math.min(startIndex + 24, times.length); i++) {
    const timeStr = times[i];
    const hour = new Date(timeStr).getHours();
    const temp = Math.round(temperatures[i]);
    const weatherCode = weatherCodes[i];
    const icon = getWeatherIcon(weatherCode);
    
    hourlyHTML += `
      <div class="hourly-item">
        <div class="hourly-time">${String(hour).padStart(2, '0')}:00</div>
        <i class="fa-solid ${icon} hourly-icon"></i>
        <div class="hourly-temp">${temp}°</div>
      </div>
    `;
  }

  hourlyHTML += `</div></div>`;
  return hourlyHTML;
}

function getMoonPhase(date) {
  // Calcolo della fase lunare basato su un ciclo di 29.5 giorni
  // Data di riferimento: Luna nuova il 2000-01-06
  const referenceDate = new Date(2000, 0, 6);
  const daysSinceReference = (date - referenceDate) / (1000 * 60 * 60 * 24);
  const lunarCycle = 29.53058867; // Ciclo lunare in giorni
  const phase = (daysSinceReference % lunarCycle) / lunarCycle;

  if (phase < 0.125) return "🌑 Luna Nuova";
  if (phase < 0.25) return "🌒 Luna Crescente";
  if (phase < 0.375) return "🌓 Primo Quarto";
  if (phase < 0.5) return "🌔 Gibbosa Crescente";
  if (phase < 0.625) return "🌕 Luna Piena";
  if (phase < 0.75) return "🌖 Gibbosa Calante";
  if (phase < 0.875) return "🌗 Ultimo Quarto";
  return "🌘 Luna Calante";
}

function getSunriseSunset(dailyData) {
  if (!dailyData || !dailyData.sunrise || !dailyData.sunset) {
    return "";
  }

  const sunrise = dailyData.sunrise[0]; // Primo giorno
  const sunset = dailyData.sunset[0];

  // Estrai ora da "2026-04-15T06:30"
  const sunriseTime = sunrise.split('T')[1];
  const sunsetTime = sunset.split('T')[1];

  return `
    <div class="sun-section">
      <div class="sun-item">
        <i class="fa-solid fa-sun sun-icon sunrise"></i>
        <div class="sun-text">
          <div class="sun-label">ALBA</div>
          <div class="sun-time">${sunriseTime}</div>
        </div>
      </div>
      <div class="sun-item">
        <i class="fa-solid fa-moon sun-icon sunset"></i>
        <div class="sun-text">
          <div class="sun-label">TRAMONTO</div>
          <div class="sun-time">${sunsetTime}</div>
        </div>
      </div>
    </div>
  `;
}

function getDailyExtreme(dailyData) {
  if (!dailyData || !dailyData.temperature_2m_max || !dailyData.temperature_2m_min) {
    return "";
  }

  const maxTemp = Math.round(dailyData.temperature_2m_max[0]);
  const minTemp = Math.round(dailyData.temperature_2m_min[0]);

  return `
    <div class="temperature-section">
      <div class="temp-item max">
        <i class="fa-solid fa-arrow-up temp-icon"></i>
        <div class="temp-label">Max</div>
        <div class="temp-value">${maxTemp}°</div>
      </div>
      <div class="temp-item min">
        <i class="fa-solid fa-arrow-down temp-icon"></i>
        <div class="temp-label">Min</div>
        <div class="temp-value">${minTemp}°</div>
      </div>
    </div>
  `;
}

searchBtn.addEventListener("click", searchWeather);

clearBtn.addEventListener("click", clearForm);

function clearForm() {
  result.classList.remove('animate-expand-in');
  result.classList.add('animate-expand-out');
  
  setTimeout(() => {
    cityInput.value = "";
    result.innerHTML = `<p class="result-placeholder">
      Inserisci una città per visualizzare i dati meteo.
    </p>`;
    result.classList.remove('animate-expand-out');
    cityInput.focus();
  }, 400);
}

cityInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    searchWeather();
  }
});