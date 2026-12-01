(() => {
  const centre = [40.4168, -3.7038];
  const resourceId = "202087-0-trafico-intensidad";
  const api = "https://datos.madrid.es/api/3/action/datastore_search";
  const map = L.map("map", { zoomControl: false }).setView(centre, 13);
  const street = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>'
  });
  const satellite = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 18,
    attribution: "Tiles &copy; Esri"
  });
  street.addTo(map);
  L.control.zoom({ position: "topright" }).addTo(map);
  const trafficLayer = L.layerGroup().addTo(map);
  let activeLayer = "street";
  let points = [];
  let callbackId = 0;
  const byId = id => document.getElementById(id);
  const number = value => {
    if (value === null || value === undefined || value === "") return null;
    const result = Number(String(value).replace(",", "."));
    return Number.isFinite(result) ? result : null;
  };
  const field = (record, candidates) => {
    const keys = Object.keys(record || {});
    for (const candidate of candidates) {
      const key = keys.find(item => item.toLowerCase() === candidate.toLowerCase());
      if (key && record[key] !== null && record[key] !== "") return record[key];
    }
    return null;
  };
  function getCoordinates(record) {
    const point = field(record, ["geo_point_2d", "geopoint", "coordinates", "location"]);
    if (point && typeof point === "object") {
      const lat = number(point.lat ?? point.latitude ?? point[1]);
      const lon = number(point.lon ?? point.lng ?? point.longitude ?? point[0]);
      if (lat !== null && lon !== null && Math.abs(lat) < 90 && Math.abs(lon) < 180) return [lat, lon];
    }
    const lat = number(field(record, ["lat", "latitude", "latitud"]));
    const lon = number(field(record, ["lon", "lng", "longitude", "longitud"]));
    if (lat !== null && lon !== null && Math.abs(lat) < 90 && Math.abs(lon) < 180) return [lat, lon];
    const x = number(field(record, ["coordenada_x", "coord_x", "utm_x", "x"]));
    const y = number(field(record, ["coordenada_y", "coord_y", "utm_y", "y"]));
    if (x !== null && y !== null && x > 10000 && y > 10000 && window.proj4) {
      try {
        const result = proj4("EPSG:25830", "EPSG:4326", [x, y]);
        if (Math.abs(result[1]) < 90 && Math.abs(result[0]) < 180) return [result[1], result[0]];
      } catch (error) { console.warn("Could not convert traffic sensor coordinates", error); }
    }
    return null;
  }
  function condition(record) {
    const value = String(field(record, ["nivel_servicio", "nivelServicio", "nivel_de_servicio", "estado", "level"]) || "").toLowerCase();
    if (value.includes("congest") || value.includes("retencion") || value.includes("retención") || value === "3" || value === "4") return "congested";
    if (value.includes("lent") || value.includes("slow") || value === "2") return "slow";
    if (value.includes("fluid") || value.includes("normal") || value === "1") return "fluid";
    const speed = number(field(record, ["velocidad", "speed", "velocidad_media"]));
    if (speed !== null) return speed < 20 ? "congested" : speed < 40 ? "slow" : "fluid";
    const intensity = number(field(record, ["intensidad", "intensity", "vehiculos_hora"]));
    if (intensity !== null) return intensity > 1800 ? "congested" : intensity > 900 ? "slow" : "fluid";
    return "unknown";
  }
  function normalize(records) {
    return records.map((record, index) => {
      const coords = getCoordinates(record);
      if (!coords || coords[0] < 40.25 || coords[0] > 40.62 || coords[1] < -3.95 || coords[1] > -3.48) return null;
      return {
        name: field(record, ["nombre", "denominacion", "ubicacion", "location", "punto_medida"]) || "Traffic measuring point",
        intensity: number(field(record, ["intensidad", "intensity", "vehiculos_hora"])),
        speed: number(field(record, ["velocidad", "speed"])),
        occupation: number(field(record, ["ocupacion", "occupation"])),
        level: condition(record),
        date: field(record, ["fecha_hora", "fecha", "timestamp", "updated_at"]),
        coords,
        key: field(record, ["id", "idelem", "identificador", "codigo"]) || index
      };
    }).filter(Boolean);
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" })[char]);
  }
  function showMarkers() {
    trafficLayer.clearLayers();
    points.forEach(point => {
      const markerClass = point.level === "unknown" ? "fluid" : point.level;
      const marker = L.marker(point.coords, {
        icon: L.divIcon({ className: "", html: '<span class="traffic-marker '+markerClass+'"></span>', iconSize: [11,11], iconAnchor: [5,5] })
      });
      const html = '<div class="traffic-popup"><b>'+escapeHTML(point.name)+'</b>'+
        '<span>Condition: <strong>'+escapeHTML(point.level)+'</strong></span>'+
        (point.intensity !== null ? '<span>Intensity: '+point.intensity.toLocaleString("en-GB")+' vehicles/hour</span>' : '')+
        (point.speed !== null ? '<span>Speed: '+point.speed+' km/h</span>' : '')+
        (point.occupation !== null ? '<span>Road occupation: '+point.occupation+'%</span>' : '')+
        (point.date ? '<span>Reading: '+escapeHTML(point.date)+'</span>' : '')+'</div>';
      marker.bindPopup(html).addTo(trafficLayer);
    });
  }
  function updateBar(name, count, total) {
    byId(name+"-bar").style.width = (total ? count / total * 100 : 0)+"%";
    byId(name+"-count").textContent = count.toLocaleString("en-GB");
  }
  function updateStats() {
    const total = points.length;
    const fluid = points.filter(point => point.level === "fluid").length;
    const slow = points.filter(point => point.level === "slow").length;
    const congested = points.filter(point => point.level === "congested").length;
    const intensities = points.map(point => point.intensity).filter(value => value !== null);
    const average = intensities.length ? Math.round(intensities.reduce((sum, value) => sum + value, 0) / intensities.length) : null;
    byId("sensor-total").textContent = total ? total.toLocaleString("en-GB") : "—";
    byId("average-intensity").textContent = average === null ? "—" : average.toLocaleString("en-GB");
    byId("sensor-note").textContent = total ? "Geolocated readings from Madrid's public feed" : "No geolocated readings returned yet";
    updateBar("fluid", fluid, total);
    updateBar("slow", slow, total);
    updateBar("congested", congested, total);
    byId("station-count").textContent = total ? total.toLocaleString("en-GB")+" GEOGRAPHICALLY LOCATED MEASUREMENTS" : "NO GEOGRAPHICALLY LOCATED MEASUREMENTS";
  }
  function requestJSONP(url) {
    return new Promise((resolve, reject) => {
      const callback = "cityPulseData"+(++callbackId);
      const script = document.createElement("script");
      const timeout = setTimeout(() => { cleanup(); reject(new Error("Request timed out")); }, 16000);
      function cleanup() { clearTimeout(timeout); delete window[callback]; script.remove(); }
      window[callback] = data => { cleanup(); resolve(data); };
      script.onerror = () => { cleanup(); reject(new Error("The city data service could not be reached")); };
      script.src = url+(url.includes("?") ? "&" : "?")+"callback="+callback;
      document.head.appendChild(script);
    });
  }
  async function loadTraffic() {
    byId("data-status").textContent = "UPDATING MADRID DATA";
    try {
      const url = api+"?resource_id="+encodeURIComponent(resourceId)+"&limit=5000";
      const response = await requestJSONP(url);
      if (!response || !response.success) throw new Error("The data service returned an unsuccessful response");
      const records = response.result && Array.isArray(response.result.records) ? response.result.records : [];
      points = normalize(records);
      showMarkers();
      updateStats();
      byId("updated-at").textContent = new Date().toLocaleTimeString("en-GB", {hour:"2-digit", minute:"2-digit", timeZone:"Europe/Madrid"});
      byId("data-status").textContent = points.length ? "MADRID DATA CONNECTED" : "DATA CONNECTED · NO MAPPED POINTS";
      byId("sensor-note").textContent = points.length ? "Source: Madrid City Council" : "Feed reached, but coordinate fields could not be mapped";
    } catch (error) {
      byId("data-status").textContent = "LIVE DATA UNAVAILABLE";
      byId("sensor-note").textContent = "Madrid's feed could not be reached. The real map is still available.";
      byId("station-count").textContent = "TRAFFIC FEED UNAVAILABLE · TRY AGAIN LATER";
      byId("updated-at").textContent = "—";
      console.warn("CityPulse traffic feed:", error);
    }
  }
  function updateClock() {
    byId("local-time").textContent = new Date().toLocaleTimeString("en-GB", {hour:"2-digit", minute:"2-digit", timeZone:"Europe/Madrid"});
  }
  document.querySelectorAll("[data-map-layer]").forEach(button => button.addEventListener("click", () => {
    const next = button.dataset.mapLayer;
    if (next === activeLayer) return;
    map.removeLayer(activeLayer === "street" ? street : satellite);
    (next === "street" ? street : satellite).addTo(map);
    activeLayer = next;
    document.querySelectorAll("[data-map-layer]").forEach(item => item.classList.toggle("active", item === button));
  }));
  byId("locate-btn").addEventListener("click", () => map.flyTo(centre, 13, {duration:.8}));
  document.querySelectorAll(".place").forEach(button => button.addEventListener("click", () => {
    map.flyTo([Number(button.dataset.lat), Number(button.dataset.lng)], Number(button.dataset.zoom), {duration:.9});
  }));
  updateClock();
  setInterval(updateClock, 15000);
  loadTraffic();
  setInterval(loadTraffic, 5*60*1000);
  setTimeout(() => map.invalidateSize(), 250);
  window.addEventListener("resize", () => map.invalidateSize());
})();