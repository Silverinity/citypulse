(() => {
  "use strict";

  if (window.proj4) {
    window.proj4.defs("EPSG:25830", "+proj=utm +zone=30 +ellps=GRS80 +units=m +no_defs +type=crs");
  }

  const CONFIG = {
    centre: [40.4168, -3.7038],
    trafficResource: "202087-0-trafico-intensidad",
    api: "https://datos.madrid.es/api/3/action/datastore_search",
    refreshMs: 5 * 60 * 1000,
    maxRecords: 5000,
    bounds: { south: 40.20, north: 40.70, west: -4.10, east: -3.35 }
  };

  const AREAS = {
    madrid: { name: "Madrid", centre: [40.4168, -3.7038], zoom: 12 },
    centro: { name: "Centro", centre: [40.4168, -3.7038], zoom: 14 },
    chamberi: { name: "Chamberí", centre: [40.4348, -3.7032], zoom: 14 },
    "ciudad-lineal": { name: "Ciudad Lineal", centre: [40.4454, -3.6508], zoom: 13 },
    salamanca: { name: "Salamanca", centre: [40.4301, -3.6792], zoom: 14 },
    retiro: { name: "Retiro", centre: [40.4112, -3.6768], zoom: 14 },
    chamartin: { name: "Chamartín", centre: [40.4637, -3.6764], zoom: 13 },
    tetuan: { name: "Tetuán", centre: [40.4615, -3.6994], zoom: 14 },
    arganzuela: { name: "Arganzuela", centre: [40.3981, -3.6967], zoom: 14 },
    moncloa: { name: "Moncloa-Aravaca", centre: [40.4357, -3.7293], zoom: 13 },
    latina: { name: "Latina", centre: [40.4032, -3.7458], zoom: 13 },
    carabanchel: { name: "Carabanchel", centre: [40.3827, -3.7395], zoom: 13 },
    usera: { name: "Usera", centre: [40.3855, -3.7065], zoom: 14 },
    vallecas: { name: "Puente de Vallecas", centre: [40.3897, -3.6627], zoom: 13 },
    "villa-vallecas": { name: "Villa de Vallecas", centre: [40.3678, -3.6212], zoom: 13 },
    moratalaz: { name: "Moratalaz", centre: [40.4072, -3.6457], zoom: 14 },
    vicalvaro: { name: "Vicálvaro", centre: [40.4015, -3.6085], zoom: 13 },
    "san-blas": { name: "San Blas-Canillejas", centre: [40.4337, -3.6151], zoom: 13 },
    hortaleza: { name: "Hortaleza", centre: [40.4755, -3.6414], zoom: 13 },
    fuencarral: { name: "Fuencarral-El Pardo", centre: [40.5045, -3.6964], zoom: 12 },
    barajas: { name: "Barajas", centre: [40.4736, -3.5777], zoom: 13 },
    villaverde: { name: "Villaverde", centre: [40.3451, -3.7114], zoom: 13 }
  };

  const LEVELS = {
    fluid: { label: "Fluid", colour: "#4e956b", code: 0 },
    slow: { label: "Slow", colour: "#d2a33d", code: 1 },
    retentions: { label: "Queues", colour: "#df8541", code: 2 },
    congested: { label: "Congested", colour: "#c65e54", code: 3 },
    unknown: { label: "No reading", colour: "#a8b0aa", code: null }
  };

  const $ = id => document.getElementById(id);
  const number = value => {
    if (value === null || value === undefined || value === "") return null;
    const parsed = Number(String(value).trim().replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
  };
  const cleanMetric = value => {
    const parsed = number(value);
    return parsed !== null && parsed >= 0 ? parsed : null;
  };
  const escapeHTML = value => String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);

  function getMapField(record, name) {
    const key = Object.keys(record || {}).find(item => item.toLowerCase() === name.toLowerCase());
    return key ? record[key] : null;
  }

  function projectCoordinates(record) {
    const x = number(getMapField(record, "st_x"));
    const y = number(getMapField(record, "st_y"));
    if (x === null || y === null || !window.proj4) return null;
    try {
      const projected = window.proj4("EPSG:25830", "EPSG:4326", [x, y]);
      const lat = projected[1];
      const lon = projected[0];
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      if (lat < CONFIG.bounds.south || lat > CONFIG.bounds.north ||
          lon < CONFIG.bounds.west || lon > CONFIG.bounds.east) return null;
      return [lat, lon];
    } catch (error) {
      console.warn("Could not project a Madrid traffic point.", error);
      return null;
    }
  }

  function classify(record, invalid) {
    if (invalid) return "unknown";
    const raw = number(getMapField(record, "nivelServicio"));
    if (raw === 0) return "fluid";
    if (raw === 1) return "slow";
    if (raw === 2) return "retentions";
    if (raw === 3) return "congested";
    return "unknown";
  }

  function normalizeRecords(records) {
    return records.map((record, index) => {
      const coordinates = projectCoordinates(record);
      if (!coordinates) return null;

      const quality = String(getMapField(record, "error") || "N").toUpperCase();
      const invalid = quality === "S";
      const point = {
        id: String(getMapField(record, "idelem") || getMapField(record, "_id") || index + 1),
        name: String(getMapField(record, "descripcion") || "Traffic measurement point"),
        coordinates,
        level: classify(record, invalid),
        intensity: invalid ? null : cleanMetric(getMapField(record, "intensidad")),
        load: invalid ? null : cleanMetric(getMapField(record, "carga")),
        occupancy: invalid ? null : cleanMetric(getMapField(record, "ocupacion")),
        quality,
        timestamp: getMapField(record, "fecha_hora") || null,
        marker: null
      };
      return point;
    }).filter(Boolean);
  }

  const map = L.map("map", {
    zoomControl: false,
    preferCanvas: true,
    minZoom: 10,
    maxZoom: 18
  }).setView(CONFIG.centre, 12);

  const streetTiles = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>'
  });
  const satelliteTiles = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 18,
    attribution: "Tiles &copy; Esri"
  });
  streetTiles.addTo(map);
  L.control.zoom({ position: "bottomright" }).addTo(map);

  const canvasRenderer = L.canvas({ padding: 0.4 });
  const trafficLayer = L.layerGroup().addTo(map);
  const activeFilters = new Set(Object.keys(LEVELS));
  let activeBase = "street";
  let points = [];
  let selectedPoint = null;
  let requestNumber = 0;
  let refreshTimer = null;

  function setConnection(state, message) {
    $("connection-dot").className = "connection-dot" + (state === "online" ? " online" : state === "error" ? " error" : "");
    $("data-status").textContent = message;
  }

  function formatMetric(value, suffix = "") {
    if (value === null || value === undefined) return "—";
    return Math.round(value).toLocaleString("en-GB") + suffix;
  }

  function pointPopup(point) {
    const level = LEVELS[point.level];
    return '<div class="sensor-popup">' +
      '<div class="sensor-popup-title">' + escapeHTML(point.name) + '</div>' +
      '<div class="sensor-popup-line"><span>Intensity</span><strong>' + formatMetric(point.intensity) + (point.intensity === null ? "" : " veh/h") + '</strong></div>' +
      '<div class="sensor-popup-line"><span>Road load</span><strong>' + formatMetric(point.load, point.load === null ? "" : "%") + '</strong></div>' +
      '<div class="sensor-popup-status"><i style="background:' + level.colour + '"></i>' + level.label + '</div>' +
      '</div>';
  }

  function selectPoint(point) {
    if (selectedPoint && selectedPoint.marker) {
      selectedPoint.marker.setStyle({ radius: 4.1, weight: 1.15, fillOpacity: 0.92 });
    }
    selectedPoint = point;
    if (point.marker) {
      point.marker.setStyle({ radius: 7, weight: 2, fillOpacity: 1 });
      point.marker.bringToFront();
    }
    $("empty-selection").hidden = true;
    $("selection-content").hidden = false;
    $("selected-id").textContent = "ID " + point.id;
    $("selected-name").textContent = point.name;
    const level = LEVELS[point.level];
    $("selected-status").style.background = point.level === "unknown" ? "#eff1ef" : level.colour + "18";
    $("selected-status").style.color = point.level === "unknown" ? "#78827a" : level.colour;
    $("selected-status").querySelector("i").style.background = level.colour;
    $("selected-status").querySelector("span").textContent = level.label;
    $("selected-intensity").textContent = formatMetric(point.intensity);
    $("selected-load").textContent = formatMetric(point.load, point.load === null ? "" : "%");
    $("selected-occupancy").textContent = formatMetric(point.occupancy, point.occupancy === null ? "" : "%");
    $("selected-footnote").textContent = point.quality === "E"
      ? "The source marks this reading as lower quality. Treat it with caution."
      : point.quality === "S"
        ? "The source marks this reading as invalid; measurement values are not shown."
        : "Latest available values for this individual measurement point.";
    if (point.marker) point.marker.openPopup();
  }

  function createMarker(point) {
    const colour = LEVELS[point.level].colour;
    const marker = L.circleMarker(point.coordinates, {
      renderer: canvasRenderer,
      radius: 4.1,
      color: "#fbfcf9",
      weight: 1.15,
      opacity: 0.95,
      fillColor: colour,
      fillOpacity: 0.92
    });
    marker.bindPopup(pointPopup(point), { closeButton: false, offset: [0, -2] });
    marker.on("click", () => selectPoint(point));
    point.marker = marker;
    return marker;
  }

  function isVisibleBySearch(point) {
    const query = $("sensor-search").value.trim().toLocaleLowerCase();
    return !query || point.name.toLocaleLowerCase().includes(query) || point.id.toLocaleLowerCase().includes(query);
  }

  function renderMarkers() {
    trafficLayer.clearLayers();
    let visible = 0;
    points.forEach(point => {
      if (!activeFilters.has(point.level) || !isVisibleBySearch(point)) {
        point.marker = null;
        return;
      }
      const marker = createMarker(point);
      marker.addTo(trafficLayer);
      if (point === selectedPoint) marker.setStyle({ radius: 7, weight: 2, fillOpacity: 1 });
      visible += 1;
    });
    $("visible-count").querySelector("b").textContent = visible.toLocaleString("en-GB");
    if (selectedPoint && (!activeFilters.has(selectedPoint.level) || !isVisibleBySearch(selectedPoint))) {
      selectedPoint = null;
      $("empty-selection").hidden = false;
      $("selection-content").hidden = true;
      $("selected-id").textContent = "—";
    }
  }

  function updateDistribution() {
    const total = points.length;
    const counts = { fluid: 0, slow: 0, retentions: 0, congested: 0, unknown: 0 };
    points.forEach(point => counts[point.level] += 1);
    const valid = total - counts.unknown;
    $("valid-count").textContent = valid.toLocaleString("en-GB") + " classified";
    Object.entries(counts).forEach(([level, count]) => {
      $(level + "-count").textContent = count.toLocaleString("en-GB");
      const percentage = total ? count / total * 100 : 0;
      const stack = document.querySelector(".stack-" + level);
      stack.style.width = percentage + "%";
      $("dist-" + level).style.width = percentage + "%";
      $("dist-" + level + "-value").textContent = total ? Math.round(percentage) + "%" : "—";
    });
  }

  function updateOverview() {
    const intensities = points.map(point => point.intensity).filter(value => value !== null);
    const loads = points.map(point => point.load).filter(value => value !== null);
    const averageIntensity = intensities.length
      ? intensities.reduce((sum, value) => sum + value, 0) / intensities.length
      : null;
    const averageLoad = loads.length
      ? loads.reduce((sum, value) => sum + value, 0) / loads.length
      : null;
    $("sensor-total").textContent = points.length ? points.length.toLocaleString("en-GB") : "—";
    $("average-intensity").textContent = formatMetric(averageIntensity);
    $("average-load").innerHTML = averageLoad === null ? "—<small>%</small>" : Math.round(averageLoad) + "<small>%</small>";
    updateDistribution();
    $("map-foot-status").textContent = points.length
      ? points.length.toLocaleString("en-GB") + " MEASUREMENT POINTS MAPPED"
      : "NO MEASUREMENT POINTS AVAILABLE";
  }

  function updateMapCount() {
    const bounds = map.getBounds();
    let count = 0;
    points.forEach(point => {
      if (bounds.contains(point.coordinates) && activeFilters.has(point.level) && isVisibleBySearch(point)) count += 1;
    });
    $("visible-count").querySelector("b").textContent = count.toLocaleString("en-GB");
  }

  function jsonp(url) {
    return new Promise((resolve, reject) => {
      const callbackName = "cityPulseResponse" + (++requestNumber);
      const script = document.createElement("script");
      let finished = false;
      const timeout = window.setTimeout(() => finish(new Error("The city data request timed out.")), 18000);
      function finish(error, data) {
        if (finished) return;
        finished = true;
        window.clearTimeout(timeout);
        delete window[callbackName];
        script.remove();
        if (error) reject(error);
        else resolve(data);
      }
      window[callbackName] = data => finish(null, data);
      script.onerror = () => finish(new Error("Madrid's data service could not be reached."));
      script.src = url + (url.includes("?") ? "&" : "?") + "callback=" + callbackName;
      document.head.appendChild(script);
    });
  }

  async function loadTraffic() {
    const button = $("refresh-button");
    button.classList.add("is-loading");
    button.disabled = true;
    setConnection("pending", "UPDATING MADRID DATA");
    try {
      const query = CONFIG.api + "?resource_id=" + encodeURIComponent(CONFIG.trafficResource) +
        "&limit=" + CONFIG.maxRecords;
      const response = await jsonp(query);
      if (!response || !response.success || !response.result || !Array.isArray(response.result.records)) {
        throw new Error("The city data service returned an unexpected response.");
      }
      const nextPoints = normalizeRecords(response.result.records);
      points = nextPoints;
      renderMarkers();
      updateOverview();
      updateMapCount();
      const fetchedAt = new Date();
      $("updated-at").textContent = "RETRIEVED " + fetchedAt.toLocaleTimeString("en-GB", {
        hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid"
      });
      setConnection("online", points.length ? "MADRID DATA CONNECTED" : "DATA CONNECTED · NO MAPPED POINTS");
      $("map-loading").classList.add("is-hidden");
      if (selectedPoint) {
        const updatedSelection = points.find(point => point.id === selectedPoint.id);
        if (updatedSelection) selectPoint(updatedSelection);
        else {
          selectedPoint = null;
          $("empty-selection").hidden = false;
          $("selection-content").hidden = true;
        }
      }
      if (response.result.total > response.result.records.length) {
        $("map-foot-status").textContent += " · SHOWING FIRST " + response.result.records.length.toLocaleString("en-GB") + " OF " + response.result.total.toLocaleString("en-GB");
      }
    } catch (error) {
      console.warn("CityPulse could not update traffic data:", error);
      setConnection("error", "LIVE DATA UNAVAILABLE");
      $("map-loading").classList.add("is-hidden");
      $("map-foot-status").textContent = "THE MAP IS AVAILABLE, BUT THE CITY FEED COULD NOT BE LOADED";
      if (!points.length) {
        $("sensor-total").textContent = "—";
        $("average-intensity").textContent = "—";
        $("average-load").innerHTML = "—<small>%</small>";
      }
    } finally {
      button.classList.remove("is-loading");
      button.disabled = false;
    }
  }

  function changeArea(areaId) {
    const area = AREAS[areaId] || AREAS.madrid;
    map.flyTo(area.centre, area.zoom, { duration: 0.75 });
    $("area-select").value = areaId in AREAS ? areaId : "madrid";
  }

  function updateClock() {
    $("local-time").textContent = new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid"
    });
  }

  document.querySelectorAll("[data-base]").forEach(button => {
    button.addEventListener("click", () => {
      const nextBase = button.dataset.base;
      if (nextBase === activeBase) return;
      map.removeLayer(activeBase === "street" ? streetTiles : satelliteTiles);
      (nextBase === "street" ? streetTiles : satelliteTiles).addTo(map);
      activeBase = nextBase;
      document.querySelectorAll("[data-base]").forEach(item => item.classList.toggle("active", item === button));
    });
  });

  $("area-select").addEventListener("change", event => changeArea(event.target.value));
  document.querySelectorAll("[data-area]").forEach(button => {
    button.addEventListener("click", () => changeArea(button.dataset.area));
  });
  $("reset-view").addEventListener("click", () => changeArea("madrid"));
  $("refresh-button").addEventListener("click", loadTraffic);
  $("show-all").addEventListener("click", () => {
    activeFilters.clear();
    Object.keys(LEVELS).forEach(level => activeFilters.add(level));
    document.querySelectorAll("[data-filter]").forEach(input => { input.checked = true; });
    renderMarkers();
    updateMapCount();
  });
  document.querySelectorAll("[data-filter]").forEach(input => {
    input.addEventListener("change", () => {
      if (input.checked) activeFilters.add(input.dataset.filter);
      else activeFilters.delete(input.dataset.filter);
      renderMarkers();
      updateMapCount();
    });
  });
  $("sensor-search").addEventListener("input", () => {
    renderMarkers();
    updateMapCount();
  });
  $("sensor-search").addEventListener("keydown", event => {
    if (event.key !== "Enter") return;
    const query = event.currentTarget.value.trim().toLocaleLowerCase();
    if (!query) return;
    const match = points.find(point => point.name.toLocaleLowerCase().includes(query) || point.id.toLocaleLowerCase() === query);
    if (match) {
      if (!activeFilters.has(match.level)) {
        activeFilters.add(match.level);
        const checkbox = document.querySelector('[data-filter="' + match.level + '"]');
        if (checkbox) checkbox.checked = true;
        renderMarkers();
      }
      map.flyTo(match.coordinates, 16, { duration: 0.7 });
      window.setTimeout(() => selectPoint(match), 750);
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
      event.preventDefault();
      $("sensor-search").focus();
    }
    if (event.key === "Escape" && document.activeElement === $("sensor-search")) {
      $("sensor-search").value = "";
      $("sensor-search").blur();
      renderMarkers();
      updateMapCount();
    }
  });
  map.on("moveend", updateMapCount);
  window.addEventListener("resize", () => map.invalidateSize());

  updateClock();
  window.setInterval(updateClock, 15000);
  loadTraffic();
  refreshTimer = window.setInterval(loadTraffic, CONFIG.refreshMs);
  window.addEventListener("pagehide", () => {
    if (refreshTimer) window.clearInterval(refreshTimer);
  });
  window.setTimeout(() => map.invalidateSize(), 250);
})();