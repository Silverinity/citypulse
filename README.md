# CityPulse — Madrid

CityPulse is an interactive, map-led look at Madrid's urban mobility. It uses a real street map, with traffic measurements from Madrid City Council where the public feed can be reached.

## What it includes

- Real Madrid streets, neighbourhoods, parks and landmarks through OpenStreetMap
- Street and satellite map layers
- Traffic measurement markers when the Madrid open-data feed returns mappable coordinates
- Marker details for available traffic readings
- A compact city snapshot with traffic condition counts and average intensity
- Quick navigation to Sol, Chamartín, Atocha and Salamanca
- Responsive desktop and mobile layouts

## Data sources

- **Map:** OpenStreetMap contributors. Map tiles load on demand from the standard OSM tile service. Attribution is visible on the map.
- **Traffic:** Ayuntamiento de Madrid, "Tráfico. Datos del tráfico en tiempo real" (resource ID: `202087-0-trafico-intensidad`). The city describes this feed as updating approximately every five minutes. The app requests the records through Madrid's CKAN Data API.
- **Coordinates:** Proj4js converts ETRS89 / UTM zone 30N coordinates (EPSG:25830) to map coordinates when projected coordinates are returned.

## Run locally

Open `index.html` in a browser, or serve this folder using a static web server. There is no build step or package installation.

## Data limitations

This is a visualisation, not an official traffic service. The basemap is real, but traffic coverage depends on the records and coordinate fields returned by the public endpoint. If the endpoint is unavailable, the map remains usable and the interface reports that live measurements could not be loaded. The dashboard does not invent replacement traffic values.

## Credits

Traffic data: Ayuntamiento de Madrid, Open Data Portal, CC BY 4.0. Map data and tiles: © OpenStreetMap contributors. Satellite tiles: Esri. Mapping library: Leaflet. Coordinate conversion: Proj4js.
