# CityPulse

CityPulse is a small interactive city simulator built to explore how everyday conditions can affect an urban environment.

The project starts with a fictional district called Northbridge. Adjust population density, change the weather, enable or disable city systems, and introduce events. The map and its indicators respond to those changes.

## Features

- Animated top-down city map with buildings, roads, parks and moving traffic
- Traffic, transit and population-density map layers
- Adjustable population density and weather conditions
- Public transport, green space and roadworks controls
- Stadium events, road incidents and street markets
- Live city indicators and an activity history chart
- Map panning, zooming and responsive layouts
- Reset control to return to the default scenario

## Run locally

No build step or package installation is required.

1. Clone or download this repository.
2. Open `index.html` in a browser.
3. For local development, use a simple static server if your browser restricts local files.

## Project notes

CityPulse is a visual simulation, not a live monitoring service. Its figures and map data are generated in the browser to demonstrate how different city conditions can influence one another. It does not represent a real city or provide real-world traffic, weather or environmental measurements.

The project uses plain HTML, CSS and JavaScript with Canvas for the map and chart. Google Fonts are loaded from their hosted service; system fallbacks are included.
