import React, {
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";

import {
  Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow,
  Sun, Moon, Search, MapPin, Wind, Droplets, Eye, Gauge, Sunrise,
  Sunset, Thermometer, LocateFixed, RefreshCw, CloudSun, LoaderCircle,
  CalendarDays, Navigation
} from "lucide-react";

const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

function weatherInfo(code, isDay = true) {
  if (code === 0) return { label: "Clear sky", Icon: isDay ? Sun : Moon };
  if ([1, 2].includes(code)) return { label: code === 1 ? "Mainly clear" : "Partly cloudy", Icon: CloudSun };
  if (code === 3) return { label: "Overcast", Icon: Cloud };
  if ([45, 48].includes(code)) return { label: "Foggy", Icon: CloudFog };
  if ([51, 53, 55, 56, 57].includes(code)) return { label: "Drizzle", Icon: CloudDrizzle };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: "Rain", Icon: CloudRain };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: "Snow", Icon: CloudSnow };
  if ([95, 96, 99].includes(code)) return { label: "Thunderstorm", Icon: CloudLightning };
  return { label: "Cloudy", Icon: Cloud };
}

function formatHour(value) {
  return new Date(value).toLocaleTimeString([], { hour: "numeric" });
}
function formatDay(value, index) {
  if (index === 0) return "Today";
  return new Date(`${value}T12:00:00`).toLocaleDateString([], { weekday: "short" });
}
function formatTime(value) {
  if (!value) return "--:--";
  return new Date(value).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function App() {
  const [city, setCity] = useState("Lucknow");
  const [query, setQuery] = useState("");
  const [weather, setWeather] = useState(null);
  const [place, setPlace] = useState({ name: "Lucknow", admin1: "Uttar Pradesh", country: "India", latitude: 26.8467, longitude: 80.9462 });
  const [unit, setUnit] = useState("celsius");
  const [dark, setDark] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");

  const tempUnit = unit === "celsius" ? "°C" : "°F";
  const convertTemp = (value) => {
    if (value == null) return "--";
    return Math.round(unit === "fahrenheit" ? (value * 9) / 5 + 32 : value);
  };

  const loadWeather = useCallback(async (location) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        latitude: String(location.latitude),
        longitude: String(location.longitude),
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,surface_pressure",
        hourly: "temperature_2m,precipitation_probability,weather_code,relative_humidity_2m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max",
        temperature_unit: unit,
        wind_speed_unit: "kmh",
        timezone: "auto",
        forecast_days: "7"
      });
      const response = await fetch(`${WEATHER_URL}?${params}`);
      if (!response.ok) throw new Error("Weather service is unavailable. Please try again.");
      const data = await response.json();
      setWeather(data);
      setPlace(location);
      setCity(location.name);
      setUpdatedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    } catch (err) {
      setError(err.message || "Something went wrong while loading weather.");
    } finally {
      setLoading(false);
    }
  }, [unit]);

  useEffect(() => {
    loadWeather(place);
    // Initial load only; unit changes are handled by the next effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (weather) loadWeather(place);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit]);

  async function searchCity(event) {
    event.preventDefault();
    const search = query.trim();
    if (!search) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ name: search, count: "1", language: "en", format: "json" });
      const response = await fetch(`${GEO_URL}?${params}`);
      if (!response.ok) throw new Error("Unable to search for this city.");
      const data = await response.json();
      if (!data.results?.length) throw new Error("City not found. Check the spelling and try again.");
      const result = data.results[0];
      const location = {
        name: result.name,
        admin1: result.admin1 || "",
        country: result.country || "",
        latitude: result.latitude,
        longitude: result.longitude
      };
      setQuery("");
      await loadWeather(location);
    } catch (err) {
      setError(err.message || "City search failed.");
      setLoading(false);
    }
  }

  function useMyLocation() {
    setError("");
    if (!navigator.geolocation) {
      setError("Your browser does not support location detection.");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const params = new URLSearchParams({
          latitude: String(coords.latitude), longitude: String(coords.longitude),
          count: "1", language: "en", format: "json"
        });
        const response = await fetch(`${GEO_URL}?${params}`);
        const data = await response.json();
        const result = data.results?.[0];
        await loadWeather({
          name: result?.name || "Your location",
          admin1: result?.admin1 || "",
          country: result?.country || "",
          latitude: coords.latitude,
          longitude: coords.longitude
        });
      } catch {
        await loadWeather({ name: "Your location", admin1: "", country: "", latitude: coords.latitude, longitude: coords.longitude });
      }
    }, () => {
      setLoading(false);
      setError("Location permission was denied. Search for a city instead.");
    }, { enableHighAccuracy: false, timeout: 10000 });
  }

  const current = weather?.current;
  const currentInfo = current ? weatherInfo(current.weather_code, current.is_day === 1) : { label: "Loading", Icon: CloudSun };
  const CurrentIcon = currentInfo.Icon;
  const hourly = useMemo(() => {
    if (!weather?.hourly) return [];
    const now = new Date();
    const start = weather.hourly.time.findIndex((time) => new Date(time) >= now);
    return weather.hourly.time.slice(Math.max(0, start), Math.max(0, start) + 12).map((time, offset) => {
      const i = Math.max(0, start) + offset;
      const info = weatherInfo(weather.hourly.weather_code[i], true);
      return { time, temp: weather.hourly.temperature_2m[i], rain: weather.hourly.precipitation_probability[i], Icon: info.Icon, label: info.label };
    });
  }, [weather]);

  const daily = weather?.daily;
  const details = [
    { label: "Feels like", value: `${convertTemp(current?.apparent_temperature)}${tempUnit}`, Icon: Thermometer },
    { label: "Humidity", value: `${current?.relative_humidity_2m ?? "--"}%`, Icon: Droplets },
    { label: "Wind speed", value: `${Math.round(current?.wind_speed_10m ?? 0)} km/h`, Icon: Wind },
    { label: "Pressure", value: `${Math.round(current?.surface_pressure ?? 0)} hPa`, Icon: Gauge }
  ];

  return (
    <main className={`app ${dark ? "dark" : "light"}`}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="shell">
        <header className="topbar">
          <a className="brand" href="#" aria-label="WeatherNow home">
            <span className="brand-mark"><CloudSun size={23} /></span>
            <span>Weather<span className="brand-accent">Now</span></span>
          </a>
          <div className="top-actions">
            <button className="icon-button" onClick={() => setUnit(unit === "celsius" ? "fahrenheit" : "celsius")} title="Change temperature unit">
              °{unit === "celsius" ? "C" : "F"}
            </button>
            <button className="icon-button" onClick={() => setDark(!dark)} title="Toggle theme">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        <section className="intro">
          <div>
            <p className="eyebrow"><span className="live-dot" /> LIVE WEATHER UPDATE</p>
            <h1>Weather forecast</h1>
            <p className="subheading">Your day, at a glance.</p>
          </div>
          <form className="search-form" onSubmit={searchCity}>
            <Search size={19} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search any city..." aria-label="Search city" />
            <button type="submit" disabled={loading || !query.trim()}>Search</button>
          </form>
        </section>

        <div className="location-row">
          <div className="location-name">
            <MapPin size={17} />
            <strong>{place.name}</strong>
            <span>{[place.admin1, place.country].filter(Boolean).join(", ")}</span>
          </div>
          <div className="location-actions">
            <span className="updated">Updated {updatedAt || "—"}</span>
            <button className="text-button" onClick={useMyLocation}><LocateFixed size={15} /> Use my location</button>
            <button className="refresh-button" onClick={() => loadWeather(place)} title="Refresh weather" disabled={loading}><RefreshCw size={16} className={loading ? "spin" : ""} /></button>
          </div>
        </div>

        {error && <div className="error-banner" role="alert">{error}</div>}
        {loading && !weather && <div className="loading-state"><LoaderCircle className="spin" size={28} /> Fetching weather data...</div>}

        {weather && (
          <>
            <section className="hero-grid">
              <div className="current-card glass-card">
                <div className="current-top">
                  <div>
                    <p className="card-kicker">CURRENT WEATHER</p>
                    <h2>{currentInfo.label}</h2>
                    <p className="current-date">{new Date(current.time).toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}</p>
                  </div>
                  <div className="hero-weather-icon"><CurrentIcon size={76} strokeWidth={1.35} /></div>
                </div>
                <div className="temperature-row">
                  <div className="big-temp">{convertTemp(current.temperature_2m)}<span>{tempUnit}</span></div>
                  <div className="temp-extra">
                    <span>Feels like {convertTemp(current.apparent_temperature)}{tempUnit}</span>
                    <span>Precipitation {current.precipitation ?? 0} mm</span>
                  </div>
                </div>
                <div className="hero-bottom">
                  <span><MapPin size={14} /> {place.name}</span>
                  <span><Wind size={14} /> {Math.round(current.wind_speed_10m)} km/h wind</span>
                </div>
              </div>
              <div className="details-grid">
                {details.map(({ label, value, Icon }) => (
                  <div className="detail-card glass-card" key={label}>
                    <div className="detail-icon"><Icon size={19} /></div>
                    <span className="detail-label">{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
                <div className="detail-card glass-card sun-card">
                  <div className="detail-icon"><Sunrise size={19} /></div>
                  <span className="detail-label">Sunrise</span>
                  <strong>{formatTime(daily?.sunrise?.[0])}</strong>
                </div>
                <div className="detail-card glass-card sun-card">
                  <div className="detail-icon sunset-icon"><Sunset size={19} /></div>
                  <span className="detail-label">Sunset</span>
                  <strong>{formatTime(daily?.sunset?.[0])}</strong>
                </div>
              </div>
            </section>

            <section className="section-block">
              <div className="section-heading">
                <div><p className="card-kicker">THE NEXT HOURS</p><h2>Hourly forecast</h2></div>
                <span className="section-note">Next 12 hours</span>
              </div>
              <div className="hourly-card glass-card">
                {hourly.map((item, i) => {
                  const Icon = item.Icon;
                  return (
                    <div className={`hour-item ${i === 0 ? "hour-current" : ""}`} key={item.time}>
                      <span className="hour-time">{i === 0 ? "Now" : formatHour(item.time)}</span>
                      <Icon size={23} className="hour-icon" />
                      <strong>{convertTemp(item.temp)}°</strong>
                      <span className="rain-chance"><Droplets size={11} /> {item.rain ?? 0}%</span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="section-block">
              <div className="section-heading">
                <div><p className="card-kicker">PLAN AHEAD</p><h2>7-day forecast</h2></div>
                <span className="section-note"><CalendarDays size={15} /> This week</span>
              </div>
              <div className="weekly-card glass-card">
                {daily.time.map((day, i) => {
                  const info = weatherInfo(daily.weather_code[i], true);
                  const Icon = info.Icon;
                  return (
                    <div className="day-row" key={day}>
                      <span className="day-name">{formatDay(day, i)}</span>
                      <div className="day-condition"><Icon size={21} /><span>{info.label}</span></div>
                      <div className="day-bar"><span style={{ left: `${Math.max(0, Math.min(100, (daily.temperature_2m_min[i] + 5) * 2))}%`, width: `${Math.max(12, Math.min(100, (daily.temperature_2m_max[i] - daily.temperature_2m_min[i]) * 2.2))}%` }} /></div>
                      <span className="day-temp"><b>{convertTemp(daily.temperature_2m_max[i])}°</b><span>{convertTemp(daily.temperature_2m_min[i])}°</span></span>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        <footer className="footer">
          <span><CloudSun size={16} /> WeatherNow</span>
          <span>Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></span>
          <span className="footer-note"><Navigation size={13} /> Forecasts are estimates</span>
        </footer>
      </div>
    </main>
  );
}
