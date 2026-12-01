# CityPulse — Madrid

CityPulse is an independent city-data dashboard for Madrid. It brings mobility, environment and public-space information into one map-led interface, with live sources where they are openly available.

It is not an official service, navigation system or source of emergency information.

## What is included

### Live map and mobility
- Madrid traffic detector points from the council's direct live XML feed, using its published service-level classification.
- A separate road-segment traffic overlay from the city's KML intensity map.
- Road incidents, works, events and other mobility disruptions from the municipal KML feed.
- Search for sensors, roads and places; jump to any of Madrid's 21 districts.
- Traffic-level filters, street/satellite basemaps and selectable map layers.
- Individual sensor details: intensity, average speed, load, occupancy and source-quality flag.
- District outlines from OpenStreetMap administrative relations.
- Mapped parking, bike-rental, public-transport-stop and camera/surveillance locations from OpenStreetMap.
- Optional EMT Mobility Labs requests for BiciMAD availability, nearby bus stops and parking availability when an approved API key is configured.

### Environment
- Current weather conditions for Madrid.
- Modelled air-quality estimates, including European AQI, PM2.5, PM10, nitrogen dioxide and ozone where returned.
- Clear distinction between model estimates and measurements from official monitoring stations.

### Analytics and personal tools
- Citywide traffic distribution, average load and average intensity.
- A CityPulse condition index with its calculation explained below.
- District comparisons and high-intensity sensor rankings.
- Local history charts for road load, congestion share, European AQI and temperature.
- Traffic playback from snapshots collected by this browser.
- A basic local trend indicator after enough observations have accumulated.
- Route alternatives using public geocoding and routing services, with nearby traffic sensors shown as context.
- Saved locations, sensor alerts, air-quality threshold alerts and new-incident notifications.
- CSV export of locally collected history.
- Dark appearance and responsive layouts.

## Data sources

| Data | Source | Update / access |
| --- | --- | --- |
| Traffic sensors | [Madrid — Tráfico en tiempo real](https://datos.madrid.es/dataset/202087-0-trafico-intensidad) · [live XML feed](https://informo.madrid.es/informo/tmadrid/pm.xml) | Direct XML feed, approximately every 5 minutes; CKAN API fallback |
| Traffic road segments | [Madrid — Mapa de tramas de intensidad](https://datos.madrid.es/dataset/208223-0-trafico-intensidad-tramas) | KML feed, approximately every 5 minutes |
| Road incidents | [Madrid — Incidencias en vía pública, mapa](https://datos.madrid.es/dataset/208252-0-incidencias-viapublica-mapa) | KML feed, approximately every 5 minutes |
| Weather | [Open-Meteo Forecast API](https://open-meteo.com/en/docs) | Current model and hourly forecast |
| Air quality | [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) | Current model and hourly forecast |
| Bike, bus and parking services | [EMT Mobility Labs](https://mobilitylabs.emtmadrid.es/) and [EMT API documentation](https://datos.emtmadrid.es/m360-swagger/docs) | Requires an approved developer key for dynamic services |
| Map, districts and mapped places | [OpenStreetMap](https://www.openstreetmap.org/copyright), queried through [Overpass API](https://overpass-api.de/) | Geographic data; cached in this browser for up to 24 hours |
| Place search | [Nominatim](https://nominatim.org/) | Public geocoding service |
| Route alternatives | [OSRM demo routing service](https://project-osrm.org/) | Estimated routes; not a live-traffic routing service |

Madrid's traffic road-segment dataset publishes intensity ranges as KML and states that it is refreshed approximately every five minutes. The incident dataset includes road works, events, closures and accidents and is also refreshed approximately every five minutes.

The municipal air-quality real-time dataset is available separately, but its measurements are automatically emitted and pending validation. This version uses Open-Meteo's modelled city-level estimate for a consistent live display instead of presenting it as an official station measurement.

## Traffic interpretation

The traffic sensor feed includes:
- `idelem` and `descripcion`: detector identifier and description.
- `intensidad`: vehicles per hour.
- `velocidad`: average vehicle speed in km/h.
- `ocupacion`: detector occupancy percentage.
- `carga`: the city's road-load indicator.
- `nivelServicio`: official classification: 0 fluid, 1 slow, 2 queues, 3 congestion.
- `st_x` and `st_y`: ETRS89 / UTM zone 30N coordinates.
- `error`: source data-quality flag.

CityPulse reads the live XML feed published by Madrid's Informo service first, then attempts the open-data CKAN API as a fallback. The XML feed is documented as the real-time traffic data distribution. Coordinates are converted with Proj4js. Records without usable coordinates are not plotted. Negative measurements are treated as unavailable. Records marked with the source error code `S` are shown as having no usable reading; `E` readings remain visible with a caution.

The official `nivelServicio` value is used directly. CityPulse does not invent its own detector-level congestion thresholds.

## CityPulse condition index

The index is an independent project metric, not a city or public-authority rating.

- Traffic component: starts at 100 and applies a larger penalty to congested sensors than to queues or slow sensors.
- Air component: 100 minus the modelled European AQI, bounded between 0 and 100.
- Incident component: a simple penalty based on the number of mapped incident features.
- The available components are weighted 65% traffic, 25% air and 10% incidents. If a source is missing, the remaining weights are normalised.

This is a compact summary, not a health assessment or a prediction.

## History, playback and forecasts

CityPulse starts collecting snapshots while it is open in a browser. The history is stored in that browser's local storage; it is not uploaded to a CityPulse server and is not shared between devices.

- Snapshots are collected no more frequently than once every four minutes, normally matching the five-minute traffic refresh.
- The browser retains up to seven days of snapshots, subject to available local storage.
- Each playback snapshot contains a small sample of traffic points to keep storage use manageable.
- Historical charts do not contain information from before CityPulse was first used in that browser.
- The trend indicator compares recent average road-load observations with the preceding observation window. It is deliberately simple and is not machine learning or an official forecast.

Clearing browser storage or using another browser/device will remove or separate this local history.

## Optional EMT connection

EMT Madrid's dynamic services require a developer account and an approved identifier. Add the key in **Settings** to let CityPulse request the available BiciMAD, nearby bus-stop and parking endpoints.

The key is stored in the browser and sent directly to EMT's API for those requests. It is not sent to a CityPulse backend. Endpoint access, returned fields and availability depend on the permissions attached to the key. If a response does not contain mappable coordinates or availability values, CityPulse will not fabricate them.

The EMT API terms also require attribution; the interface includes “Powered by EMT de Madrid”.

## Important limitations

- **Traffic coverage:** a detector describes its own measurement location, not every nearby street.
- **Road overlays:** the official KML feed is fetched directly from the browser. If the source, browser CORS policy or KML conversion is unavailable, the sensor layer remains usable.
- **District statistics:** district assignment uses retrieved OpenStreetMap boundary fragments where available and falls back to the nearest district centre for points that cannot be spatially matched. Treat district comparisons as indicative.
- **Air quality and weather:** these are modelled estimates at Madrid's city centre, not readings from each official station. The map layer uses a city-level marker, not a fabricated station network.
- **Parking and BiciMAD:** live availability requires a working EMT developer key and compatible response fields. OpenStreetMap locations are shown separately and do not imply live spaces or bikes.
- **Public transport:** the map can show nearby stops. This version does not claim to show moving buses or exact arrival countdowns.
- **Cameras:** mapped camera/surveillance locations are not public live video feeds. CityPulse links to [Informo Madrid](https://informo.madrid.es/) for official traffic information.
- **Routes:** route durations come from a public routing service and do not account for current traffic. Nearby sensor readings are context only, not a route-specific traffic estimate.
- **Forecasting:** the local trend indicator needs enough observations and is not a reliable travel-time forecast.
- **Alerts:** browser notifications work only when permission is granted and the page/browser is able to run.
- **Availability:** public APIs and third-party services can change, rate-limit requests or become unavailable.

## Run locally

No build step or package installation is required. Serve the repository with any static web server, or publish it with GitHub Pages.

The page loads Leaflet, Proj4js, toGeoJSON and Chart.js from public CDNs. Live data is requested directly from the source services. A static HTTPS origin is recommended because browser geolocation, notifications and some APIs require a secure context.

## Attribution

- Traffic and incident data: Ayuntamiento de Madrid, Open Data Portal, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- EMT data: Empresa Municipal de Transportes de Madrid, subject to its [developer terms](https://mobilitylabs.emtmadrid.es/sip/terms-of-use).
- Map and geographic data: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- Weather and air-quality models: [Open-Meteo](https://open-meteo.com/).
- Routing and geocoding: OSRM and Nominatim.
- Mapping: Leaflet. Coordinate conversion: Proj4js. KML conversion: toGeoJSON. Charts: Chart.js.
