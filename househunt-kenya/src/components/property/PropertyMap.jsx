import { useEffect, useRef, useState, useMemo } from "react";
import Icon from "../common/Icon";
import { KES } from "../../utils/helpers";

// Geographic coordinates for common Kenyan estates and towns
const KENYA_COORDINATES = {
  // Nairobi Estates
  kilimani: [-1.2894, 36.7869],
  kileleshwa: [-1.2801, 36.7850],
  westlands: [-1.2674, 36.8080],
  roysambu: [-1.2185, 36.8872],
  "south b": [-1.3125, 36.8378],
  "south c": [-1.3204, 36.8276],
  karen: [-1.3197, 36.7065],
  lavington: [-1.2783, 36.7694],
  parklands: [-1.2612, 36.8219],
  ruaka: [-1.2062, 36.7766],
  kasarani: [-1.2256, 36.9015],
  embakasi: [-1.3236, 36.9069],
  ngong: [-1.3619, 36.6566],
  langata: [-1.3468, 36.7578],
  juja: [-1.1026, 37.0139],
  thika: [-1.0333, 37.0693],
  syokimau: [-1.3533, 36.9366],
  kitengela: [-1.4774, 36.9602],
  ongata: [-1.3965, 36.7578],
  rongai: [-1.3965, 36.7578],
  // Other Kenyan Towns
  mombasa: [-4.0435, 39.6682],
  kisumu: [-0.0917, 34.7680],
  nakuru: [-0.3031, 36.0800],
  eldoret: [0.5143, 35.2698],
  nanyuki: [0.0167, 37.0728],
  naivasha: [-0.7172, 36.4310],
  nairobi: [-1.2921, 36.8219],
};

function resolveCoordinates(location = "") {
  const locLower = String(location).toLowerCase();
  for (const [key, coords] of Object.entries(KENYA_COORDINATES)) {
    if (locLower.includes(key)) {
      // Add slight deterministic jitter so multiple properties in same estate don't stack completely
      const hash = locLower.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
      const jitterLat = ((hash % 11) - 5) * 0.002;
      const jitterLng = (((hash * 7) % 11) - 5) * 0.002;
      return [coords[0] + jitterLat, coords[1] + jitterLng];
    }
  }
  // Default to central Nairobi with slight offset
  return [-1.2921 + (Math.random() - 0.5) * 0.02, 36.8219 + (Math.random() - 0.5) * 0.02];
}

export default function PropertyMap({ properties = [], onView }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [leafletLoaded, setLeafletLoaded] = useState(() => Boolean(typeof window !== "undefined" && window.L));

  // Dynamically load Leaflet if not present
  useEffect(() => {
    if (typeof window === "undefined" || window.L) return;

    // Load stylesheet
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    link.crossOrigin = "";
    document.head.appendChild(link);

    // Load script
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.crossOrigin = "";
    script.onload = () => {
      setLeafletLoaded(true);
    };
    document.head.appendChild(script);

    return () => {
      // Cleanup script & link if unmounted during load
      if (link.parentNode) link.parentNode.removeChild(link);
      if (script.parentNode) script.parentNode.removeChild(script);
    };
  }, []);

  const propertiesWithCoords = useMemo(() => {
    return properties.map(p => ({
      ...p,
      coords: resolveCoordinates(p.location),
    }));
  }, [properties]);

  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current || !window.L) return;

    if (!mapInstanceRef.current) {
      // Initialize map centered on Nairobi
      const map = window.L.map(mapContainerRef.current, {
        center: [-1.2921, 36.8219],
        zoom: 12,
        scrollWheelZoom: true,
      });

      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // Clear old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    // Add new markers
    const bounds = window.L.latLngBounds();

    propertiesWithCoords.forEach(p => {
      const isTaken = p.status === "taken";
      const iconHtml = `
        <div class="map-price-marker${p.boosted ? " boosted" : ""}${isTaken ? " taken" : ""}">
          <span class="mpm-price">${KES(p.rent)}</span>
        </div>
      `;

      const customIcon = window.L.divIcon({
        html: iconHtml,
        className: "custom-map-icon",
        iconSize: [85, 32],
        iconAnchor: [42, 16],
      });

      const marker = window.L.marker(p.coords, { icon: customIcon }).addTo(map);

      marker.on("click", () => {
        setSelectedProperty(p);
      });

      bounds.extend(p.coords);
      markersRef.current.push(marker);
    });

    if (propertiesWithCoords.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  }, [leafletLoaded, propertiesWithCoords]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="property-map-wrapper">
      <div className="property-map-container" ref={mapContainerRef} />

      {!leafletLoaded && (
        <div className="map-loading-overlay">
          <Icon name="refresh" />
          <span>Loading Interactive Kenya Map…</span>
        </div>
      )}

      {selectedProperty && (
        <div className="map-selected-card">
          <button
            type="button"
            className="msc-close"
            onClick={() => setSelectedProperty(null)}
            aria-label="Close property preview"
          >
            ✕
          </button>
          <div className="msc-content">
            <div className="msc-title">{selectedProperty.title}</div>
            <div className="msc-loc"><Icon name="mapPin" /> {selectedProperty.location}</div>
            <div className="msc-rent">{KES(selectedProperty.rent)} <sub>/month</sub></div>
            <div className="msc-tags">
              <span className={`sbadge sb-${selectedProperty.status === "available" ? "av" : "tk"}`}>
                {selectedProperty.status === "available" ? "Available" : "Taken"}
              </span>
              {selectedProperty.type && <span className="tag">{selectedProperty.type}</span>}
              {selectedProperty.rooms && <span className="tag">{selectedProperty.rooms}</span>}
            </div>
            <button
              type="button"
              className="bp msc-btn"
              onClick={() => {
                onView(selectedProperty);
              }}
            >
              View Full Details →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
