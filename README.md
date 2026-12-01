# CityPulse — Madrid

CityPulse is a map-led exploration of traffic conditions across Madrid. It combines a real street map with the traffic measurements published by Madrid City Council.

## What it does

- Maps real Madrid streets and neighbourhoods using OpenStreetMap.
- Displays city traffic measurement points using the coordinates in Madrid's published dataset.
- Uses the city's own traffic-level classification: fluid, slow, queues and congested.
- Lets visitors filter the map by traffic condition.
- Opens a detail view for an individual measurement point.
- Shows current citywide measurement counts, average load and traffic intensity.
- Includes sensor search, map-style switching and shortcuts for Madrid's districts.
- Refreshes the traffic feed every five minutes, in line with the city's published update frequency.
- Adapts the map and dashboard for smaller screens.

## Data and interpretation

### Live traffic measurements

Source: [Ayuntamiento de Madrid — Tráfico. Datos del tráfico en tiempo real](https://datos.madrid.es/dataset/202087-0-trafico-intensidad).

The app reads the public CKAN Data API resource `202087-0-trafico-intensidad`. The current feed includes fields such as:

- `idelem` and `descripcion`: measurement-point identifier and description.
- `intensidad`: vehicles per hour.
- `ocupacion`: percentage of time the detector is occupied.
- `carga`: the city's road-load indicator, published from 0 to 100.
- `nivelServicio`: the official traffic classification (0 fluid, 1 slow, 2 queues, 3 congestion).
- `st_x` and `st_y`: point coordinates in ETRS89 / UTM zone 30N.
- `error`: source data-quality flag.

The coordinate values are converted to map coordinates with Proj4js. The map only plots records that have valid coordinates within the Madrid viewing bounds.

The city says the live feed is updated approximately every five minutes. Its documentation explains that the traffic level thresholds vary by measurement point, so CityPulse uses the published `nivelServicio` value instead of inventing its own congestion thresholds.

Negative numeric values indicate that a measurement is unavailable. Records marked with the source error code `S` are treated as having no usable reading. Values marked `E` remain visible, with a data-quality note in the selected-point panel.

### Map

Map tiles and geographic data: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Satellite imagery is provided by Esri and is separately attributed on the map.

## Run locally

Open `index.html` in a browser, or serve this folder with a static web server. There is no build step or package installation.

The page loads Leaflet, Proj4js and the map tiles from their public CDNs. The traffic feed is requested from Madrid's public data API using JSONP, following the API example published by the city.

## Limitations

CityPulse is an independent visualisation, not an official Madrid City Council service or a navigation tool. Sensor coverage is not uniform across the city. A measurement point represents one detector location, not every road around it. The citywide averages describe the records returned by the latest request; they are not a prediction of traffic across every street.

The project does not fabricate values when the public service is unavailable. If the feed cannot be reached, the map remains usable and the connection status reports the problem.

Historical trend charts are intentionally not included in this version. The live feed is a current snapshot, and a time-series view should only be added once a historical data source is connected properly.

## Credits

Traffic data: Ayuntamiento de Madrid, Open Data Portal, CC BY 4.0. Map data: OpenStreetMap contributors. Satellite imagery: Esri. Mapping: Leaflet. Coordinate conversion: Proj4js.
