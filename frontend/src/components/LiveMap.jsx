import { useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import maplibreWorker from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import { FiCheck, FiChevronDown, FiChevronUp, FiMapPin } from "react-icons/fi";

maplibregl.setWorkerUrl(maplibreWorker);

const MAP_STYLES = {
  bright: {
    label: "Bright",
    url: "https://tiles.openfreemap.org/styles/bright",
  },
  liberty: {
    label: "Liberty",
    url: "https://tiles.openfreemap.org/styles/liberty",
  },
  dark: {
    label: "Dark",
    url: "https://tiles.openfreemap.org/styles/dark",
  },
  fiord: {
    label: "Fiord",
    url: "https://tiles.openfreemap.org/styles/fiord",
  },
};

function useDarkMode() {
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  useEffect(() => {
    const root = document.documentElement;

    const observer = new MutationObserver(() => {
      setIsDark(root.classList.contains("dark"));
    });

    observer.observe(root, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  return isDark;
}

function createMarkerElement() {
  const wrapper = document.createElement("div");

  wrapper.className = "tg-map-marker";

  wrapper.innerHTML = `
    <div class="tg-map-marker-pulse"></div>
    <div class="tg-map-marker-dot"></div>
  `;

  return wrapper;
}

export default function LiveMap({ latitude, longitude, trail = [] }) {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const trailSourceReady = useRef(false);

  const isDark = useDarkMode();
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const [mapStatus, setMapStatus] = useState("loading");

  const [selectedStyle, setSelectedStyle] = useState(() => {
    const savedStyle = localStorage.getItem("trailguard-map-style-v2");

    if (savedStyle && MAP_STYLES[savedStyle]) {
      return savedStyle;
    }

    return document.documentElement.classList.contains("dark")
      ? "dark"
      : "bright";
  });

  const lat = Number(latitude);
  const lng = Number(longitude);

  const hasLocation = Number.isFinite(lat) && Number.isFinite(lng);
  const DEFAULT_COORDS = [85.8245, 20.2961];

  const position = useMemo(
    () => (hasLocation ? [lng, lat] : DEFAULT_COORDS),
    [lat, lng, hasLocation],
  );

  const trailPositions = useMemo(() => {
    const points = trail
      .filter(
        (point) =>
          Number.isFinite(Number(point.latitude)) &&
          Number.isFinite(Number(point.longitude)),
      )
      .map((point) => [Number(point.longitude), Number(point.latitude)]);

    if (points.length === 0 && hasLocation) {
      points.push([lng, lat]);
    }

    return points;
  }, [trail, lat, lng, hasLocation]);

  /*
   * Follow the app theme until the user explicitly picks a map style.
   */
  useEffect(() => {
    if (localStorage.getItem("trailguard-map-style-v2")) return;

    applyMapStyle(isDark ? "dark" : "bright", false);
  }, [isDark]);
  /*
   * Initialize map.
   */
  useEffect(() => {
    if (!mapContainer.current || mapRef.current) {
      return;
    }

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: MAP_STYLES[selectedStyle].url,
      center: position,
      zoom: hasLocation ? 14 : 11,
      attributionControl: false,
    });

    mapRef.current = map;

    map.addControl(
      new maplibregl.NavigationControl({
        showCompass: true,
        showZoom: true,
        visualizePitch: true,
      }),
      "top-right",
    );

    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
      }),
      "bottom-right",
    );

    map.on("load", () => {
      setMapStatus("ready");

      /*
       * Trail source.
       */
      map.addSource("trail", {
        type: "geojson",
        data: {
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: trailPositions,
          },
        },
      });

      map.addLayer({
        id: "trail-line",
        type: "line",
        source: "trail",
        layout: {
          "line-cap": "round",
          "line-join": "round",
        },
        paint: {
          "line-color": "#16B890",
          "line-width": 5,
          "line-opacity": 0.95,
          "line-dasharray": [2, 1.5],
        },
      });

      trailSourceReady.current = true;

      /*
       * Current location marker.
       */
      if (hasLocation && position) {
        const marker = new maplibregl.Marker({
          element: createMarkerElement(),
          anchor: "center",
        })
          .setLngLat(position)
          .addTo(map);

        markerRef.current = marker;
      }

      /*
       * Fit initial trail.
       */
      if (trailPositions.length > 1) {
        const bounds = new maplibregl.LngLatBounds();

        trailPositions.forEach((point) => {
          bounds.extend(point);
        });

        map.fitBounds(bounds, {
          padding: 50,
          maxZoom: 15,
          duration: 0,
        });
      }
    });

    map.on("error", () => {
      setMapStatus((previous) => (previous === "ready" ? previous : "error"));
    });

    const loadTimeout = setTimeout(() => {
      setMapStatus((previous) => (previous === "loading" ? "error" : previous));
    }, 8000);

    map.once("load", () => clearTimeout(loadTimeout));

    return () => {
      clearTimeout(loadTimeout);
      markerRef.current?.remove();
      markerRef.current = null;

      map.remove();
      mapRef.current = null;
      trailSourceReady.current = false;
    };
  }, []);

  /*
   * Update marker position.
   */
  useEffect(() => {
    if (!mapRef.current || !hasLocation || !position) return;

    if (!markerRef.current) {
      markerRef.current = new maplibregl.Marker({
        element: createMarkerElement(),
        anchor: "center",
      })
        .setLngLat(position)
        .addTo(mapRef.current);
    } else {
      markerRef.current.setLngLat(position);
    }

    mapRef.current.easeTo({
      center: position,
      duration: 1000,
    });
  }, [position, hasLocation]);

  /*
   * Update trail.
   */
  useEffect(() => {
    const map = mapRef.current;

    if (!map || !trailSourceReady.current) return;

    const source = map.getSource("trail");

    if (!source) return;

    source.setData({
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: trailPositions,
      },
    });
  }, [trailPositions]);

  /*
   * Apply a map style and restore the trail layer after the style loads.
   */
  const applyMapStyle = (styleName, persist = false) => {
    const map = mapRef.current;
    const style = MAP_STYLES[styleName];

    if (!map || !style) return;

    setSelectedStyle(styleName);
    setStyleMenuOpen(false);
    setMapStatus("loading");

    if (persist) {
      localStorage.setItem("trailguard-map-style-v2", styleName);
    }

    map.setStyle(style.url);

    map.once("style.load", () => {
      setMapStatus("ready");
      trailSourceReady.current = false;

      if (!map.getSource("trail")) {
        map.addSource("trail", {
          type: "geojson",
          data: {
            type: "Feature",
            geometry: {
              type: "LineString",
              coordinates: trailPositions,
            },
          },
        });

        map.addLayer({
          id: "trail-line",
          type: "line",
          source: "trail",
          layout: {
            "line-cap": "round",
            "line-join": "round",
          },
          paint: {
            "line-color": "#16B890",
            "line-width": 5,
            "line-opacity": 0.95,
            "line-dasharray": [2, 1.5],
          },
        });
      }

      trailSourceReady.current = true;

      if (markerRef.current && position) {
        markerRef.current.remove();

        markerRef.current = new maplibregl.Marker({
          element: createMarkerElement(),
          anchor: "center",
        })
          .setLngLat(position)
          .addTo(map);
      }
    });
  };

  const changeMapStyle = (styleName) => applyMapStyle(styleName, true);

  return (
    <div className="relative h-full min-h-[280px] w-full">
      <div
        ref={mapContainer}
        aria-label="Live location map"
        className="h-full min-h-[280px] w-full"
      />

      {/* Tile loading / unavailable feedback */}
      {mapStatus !== "ready" && (
        <div className="pointer-events-none absolute inset-0 z-[999] flex items-center justify-center bg-[color-mix(in_srgb,var(--chart-surface)_72%,transparent)] p-4">
          <div className="flex max-w-[300px] items-center gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)]/95 px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)] shadow-[var(--shadow-card)] backdrop-blur">
            {mapStatus === "loading" ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--text-muted)] border-t-[var(--action-primary)]"
                />
                <span>Loading map tiles…</span>
              </>
            ) : (
              <>
                <FiMapPin
                  aria-hidden="true"
                  className="shrink-0 text-[var(--text-accent)]"
                />
                <span>
                  Map tiles unavailable right now — live coordinates still
                  update below.
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Standby overlay when location is acquiring */}
      {!hasLocation && (
        <div className="pointer-events-none absolute inset-0 z-[998] flex items-center justify-center bg-slate-950/20 backdrop-blur-[1px]">
          <div className="flex items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)]/95 px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-[var(--shadow-card)] backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span>Waiting for GPS fix…</span>
          </div>
        </div>
      )}

      {/* Map style selector */}
      <div className="absolute left-3 top-3 z-[1000]">
        <button
          type="button"
          onClick={() => setStyleMenuOpen((value) => !value)}
          aria-expanded={styleMenuOpen}
          aria-haspopup="true"
          className="flex items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)]/95 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-[var(--shadow-card)] backdrop-blur transition hover:bg-[var(--surface-elevated)]"
        >
          <FiMapPin aria-hidden="true" className="text-[var(--text-accent)]" />
          <span>{MAP_STYLES[selectedStyle].label}</span>
          {styleMenuOpen ? (
            <FiChevronUp aria-hidden="true" className="text-[var(--text-secondary)]" />
          ) : (
            <FiChevronDown aria-hidden="true" className="text-[var(--text-secondary)]" />
          )}
        </button>

        {styleMenuOpen && (
          <div className="mt-2 w-[190px] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-1.5 shadow-[var(--shadow-card-lg)]">
            {Object.entries(MAP_STYLES).map(([key, style]) => (
              <button
                key={key}
                type="button"
                onClick={() => changeMapStyle(key)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                  selectedStyle === key
                    ? "bg-[var(--surface-accent)] font-semibold text-[var(--text-accent)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span>{style.label}</span>

                {selectedStyle === key && (
                  <FiCheck aria-hidden="true" className="text-[var(--text-accent)]" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Map legend */}
      <div className="absolute bottom-9 left-3 z-[1000] flex items-center gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)]/95 px-3 py-2 text-[11px] font-medium text-[var(--text-secondary)] shadow-[var(--shadow-card)] backdrop-blur sm:bottom-3">
        <div className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#16B890]" />
          Trail
        </div>

        <div className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-2 w-5 border-t-2 border-dashed border-[var(--text-muted)]"
          />
          Path
        </div>

        <div className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#1976D2]" />
          You
        </div>
      </div>
    </div>
  );
}
