# WeatherNow - React Weather Forecast App

A responsive weather dashboard built with React, Vite, and the free Open-Meteo APIs.

## Features
- Search worldwide cities
- Current weather conditions
- Next 12 hours forecast
- 7-day forecast
- Humidity, wind, pressure, feels-like temperature
- Sunrise and sunset
- Browser geolocation
- Celsius / Fahrenheit switch
- Dark / light theme
- Loading and error states

## APIs
- Geocoding: https://geocoding-api.open-meteo.com/v1/search
- Forecast: https://api.open-meteo.com/v1/forecast

No API key is required for non-commercial use. Please retain the Open-Meteo attribution in the app and review its terms before commercial use.

## Run in VS Code
1. Install Node.js (LTS) if it is not already installed.
2. Extract this project ZIP.
3. Open the `weather-now-react` folder in VS Code.
4. Open Terminal > New Terminal.
5. Run:

   ```bash
   npm install
   npm run dev
   ```

6. Open the local URL printed by Vite, usually http://localhost:5173.

## Build for production
```bash
npm run build
npm run preview
```
