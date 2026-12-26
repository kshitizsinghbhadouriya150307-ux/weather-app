const API = {
    geocoding: "https://geocoding-api.open-meteo.com/v1/search",
    weather: "https://api.open-meteo.com/v1/forecast"
};

const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const suggestions = document.getElementById("suggestions");
const status = document.getElementById("status");
const weatherResult = document.getElementById("weather-result");
const currentWeather = document.getElementById("current-weather");
const forecast = document.getElementById("forecast");

async function searchCity(city) {
    const url = `${API.geocoding}?name=${encodeURIComponent(city)}&count=5&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to search for the city.");
    }

    const data = await response.json();

    return data.results || [];
}
function showStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle("error", isError);
}

searchForm.addEventListener("submit", async event => {
    event.preventDefault();
    clearTimeout(debounceTimer);
    const city = cityInput.value.trim();

    suggestions.replaceChildren();
    weatherResult.hidden = true;

    if (city.length < 2 || !/\p{L}/u.test(city)) {
        showStatus("Please enter a valid city name.", true);
        return;
    }

    showStatus("Searching for city...");

    try {
        const cities = await searchCity(city);

        if (cities.length === 0) {
            showStatus("City not found. Please check the spelling.", true);
            return;
        }

        showStatus("Select a city from the results.");

        cities.forEach(city => {
            const li = document.createElement("li");
            const button = document.createElement("button");

            button.type = "button";
            button.textContent = [city.name, city.admin1, city.country]
                .filter(Boolean).join(", ");
            button.addEventListener("click", () => {
    cityInput.value = city.name;
    fetchWeather(city);
});
            li.appendChild(button);
            suggestions.appendChild(li);
        });

    } catch (error) {
        showStatus("Unable to search. Please try again.", true);
    }
});
async function fetchWeather(city) {
    suggestions.replaceChildren();
    weatherResult.hidden = true;

    showStatus("Fetching weather...");

    const url = `${API.weather}?latitude=${city.latitude}&longitude=${city.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=6`;

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Weather request failed.");
        }

        const data = await response.json();

       displayCurrentWeather(city, data);

weatherResult.hidden = false;
showStatus("");
    } catch (error) {
        showStatus("Unable to fetch weather. Please try again.", true);
    }
}
function getWeather(code) {
    if (code === 0) return ["Clear sky", "☀️"];
    if (code === 1) return ["Mainly clear", "🌤️"];
    if (code === 2) return ["Partly cloudy", "⛅"];
    if (code === 3) return ["Overcast", "☁️"];
    if ([45, 48].includes(code)) return ["Foggy", "🌫️"];
    if ([51, 53, 55, 56, 57].includes(code))
        return ["Drizzle", "🌦️"];
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code))
        return ["Rainy", "🌧️"];
    if ([71, 73, 75, 77, 85, 86].includes(code))
        return ["Snowy", "❄️"];
    if ([95, 96, 99].includes(code))
        return ["Thunderstorm", "⛈️"];

    return ["Unknown conditions", "🌡️"];
}
function displayCurrentWeather(city, data) {
    const current = data.current;
    const [condition, icon] = getWeather(current.weather_code);

    currentWeather.innerHTML = `
        <div class="weather-main">
            <div>
                <h3 id="location-name"></h3>
                <p class="temperature">${Math.round(current.temperature_2m)}°C</p>
                <p>${condition}</p>
            </div>
            <span class="weather-icon">${icon}</span>
        </div>

        <div class="weather-details">
            <div>
                <p>Humidity</p>
                <strong>${current.relative_humidity_2m}%</strong>
            </div>
            <div>
                <p>Wind Speed</p>
                <strong>${current.wind_speed_10m} km/h</strong>
            </div>
            <div>
                <p>Feels Like</p>
                <strong>${Math.round(current.apparent_temperature)}°C</strong>
            </div>
        </div>
    `;

    document.getElementById("location-name").textContent =
        [city.name, city.country].filter(Boolean).join(", ");
}
let debounceTimer;

cityInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);

    suggestions.replaceChildren();

    const city = cityInput.value.trim();

    if (city.length < 3 || !/\p{L}/u.test(city)) {
        return;
    }

    debounceTimer = setTimeout(() => {
        searchForm.requestSubmit();
    }, 500);
});