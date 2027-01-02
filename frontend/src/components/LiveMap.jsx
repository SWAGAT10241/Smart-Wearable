import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  TbCheck,
  TbChevronDown,
  TbChevronUp,
  TbCompass,
  TbMap,
  TbMapPin,
} from "react-icons/tb";
import * as maplibregl from "maplibre-gl";
import maplibreWorker from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";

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

const MAP_TRAIL_LINE_COLOR = "#16B890";
const DEFAULT_COORDS = [85.8245, 20.2961];
const MAP_STYLE_STORAGE_KEY = "trailguard-map-style";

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

function ensureTrailLayer(map, coordinates) {
  if (!map) return;

  if (!map.getSource("trail")) {
    map.addSource("trail", {
      type: "geojson",
      data: {
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates,
        },
      },
    });
  }

  if (!map.getLayer("trail-line")) {
    map.addLayer({
      id: "trail-line",
      type: "line",
      source: "trail",
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": MAP_TRAIL_LINE_COLOR,
        "line-width": 4,
        "line-opacity": 0.95,
        "line-dasharray": [2, 1.5],
      },
    });
  }
}

export default function LiveMap({ latitude, longitude, trail = [] }) {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const trailSourceReady = useRef(false);
  const activeStyleUrlRef = useRef(null);

  const isDark = useDarkMode();
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const styleMenuRef = useRef(null);

  useEffect(() => {
    if (!styleMenuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setStyleMenuOpen(false);
      }
    };
    const handlePointerDown = (event) => {
      if (styleMenuRef.current && !styleMenuRef.current.contains(event.target)) {
        setStyleMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [styleMenuOpen]);

  // "auto" tracks the app Light/Dark theme dynamically unless overridden by user
  const [stylePref, setStylePref] = useState(() => {
    try {
      const saved = localStorage.getItem(MAP_STYLE_STORAGE_KEY);
      if (saved === "auto" || (saved && MAP_STYLES[saved])) {
        return saved;
      }
    } catch {
      // Safe storage fallback
    }
    return "auto";
  });

  const resolvedStyleKey =
    stylePref === "auto" ? (isDark ? "dark" : "bright") : stylePref;

  const hasRawCoords =
    latitude !== null &&
    latitude !== undefined &&
    latitude !== "" &&
    longitude !== null &&
    longitude !== undefined &&
    longitude !== "";
  const lat = hasRawCoords ? Number(latitude) : NaN;
  const lng = hasRawCoords ? Number(longitude) : NaN;
  const hasLocation = Number.isFinite(lat) && Number.isFinite(lng);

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

  const trailRef = useRef(trailPositions);
  trailRef.current = trailPositions;

  useEffect(() => {
    try {
      localStorage.setItem(MAP_STYLE_STORAGE_KEY, stylePref);
    } catch {
      // Safe storage fallback
    }
  }, [stylePref]);

  const applyMapStyle = useCallback(
    (styleKey) => {
      const map = mapRef.current;
      const style = MAP_STYLES[styleKey];
      if (!map || !style || activeStyleUrlRef.current === style.url) return;

      activeStyleUrlRef.current = style.url;
      trailSourceReady.current = false;
      map.setStyle(style.url);

      map.once("style.load", () => {
        ensureTrailLayer(map, trailRef.current);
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
    },
    [position],
  );

  // Sync map tile style when Light/Dark theme or manual selection changes
  useEffect(() => {
    if (!mapRef.current) return;
    applyMapStyle(resolvedStyleKey);
  }, [resolvedStyleKey, applyMapStyle]);

  const mountSnapshotRef = useRef({
    position,
    hasLocation,
    resolvedStyleKey,
  });
  mountSnapshotRef.current = {
    position,
    hasLocation,
    resolvedStyleKey,
  };

  // Initialize MapLibre instance
  useEffect(() => {
    if (!mapContainer.current || mapRef.current) {
      return;
    }

    const {
      position: initPos,
      hasLocation: initHasLocation,
      resolvedStyleKey: initStyleKey,
    } = mountSnapshotRef.current;

    const initialStyle = MAP_STYLES[initStyleKey] || MAP_STYLES.bright;
    activeStyleUrlRef.current = initialStyle.url;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: initialStyle.url,
      center: initPos,
      zoom: initHasLocation ? 14 : 11,
      attributionControl: false,
    });

    mapRef.current = map;

    // Resolve optional missing OpenFreeMap POI sprite icons cleanly without console warnings
    map.on("styleimagemissing", (event) => {
      const id = event?.id;
      if (!id || map.hasImage(id)) return;
      map.addImage(id, {
        width: 1,
        height: 1,
        data: new Uint8Array(4),
      });
    });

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
      ensureTrailLayer(map, trailRef.current);
      trailSourceReady.current = true;

      if (initHasLocation && initPos) {
        markerRef.current = new maplibregl.Marker({
          element: createMarkerElement(),
          anchor: "center",
        })
          .setLngLat(initPos)
          .addTo(map);
      }

      if (trailRef.current.length > 1) {
        const bounds = new maplibregl.LngLatBounds();
        trailRef.current.forEach((point) => bounds.extend(point));
        map.fitBounds(bounds, {
          padding: 50,
          maxZoom: 15,
          duration: 0,
        });
      }
    });

    // Ensure crisp tiles/viewport when parent container expands or resizes
    let resizeObserver = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        map.resize();
      });
      resizeObserver.observe(mapContainer.current);
    }

    return () => {
      resizeObserver?.disconnect();
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
      trailSourceReady.current = false;
      activeStyleUrlRef.current = null;
    };
  }, []);

  // Update wearer marker & smoothly center when live location updates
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
      duration: 800,
    });
  }, [position, hasLocation]);

  // Update GeoJSON trail path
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

  const handleSelectStyle = (key) => {
    setStylePref(key);
    setStyleMenuOpen(false);
  };

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;

    if (trailPositions.length > 1 && !hasLocation) {
      const bounds = new maplibregl.LngLatBounds();
      trailPositions.forEach((point) => bounds.extend(point));
      map.fitBounds(bounds, { padding: 50, maxZoom: 15, duration: 500 });
      return;
    }

    map.easeTo({
      center: position,
      zoom: hasLocation ? 15 : 11,
      pitch: 0,
      bearing: 0,
      duration: 500,
    });
  };

  const currentStyleLabel =
    stylePref === "auto"
      ? `Auto · ${MAP_STYLES[resolvedStyleKey].label}`
      : MAP_STYLES[resolvedStyleKey].label;

  return (
    <div className="relative h-full min-h-[var(--map-min-height)] w-full overflow-hidden rounded-[inherit]">
      <div
        ref={mapContainer}
        className="h-full min-h-[var(--map-min-height)] w-full"
      />

      {/* Top-Left Controls: Style Selector + Re-center */}
      <div className="absolute left-[var(--space-3)] top-[var(--space-3)] z-[10] flex items-start gap-2">
        <div ref={styleMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setStyleMenuOpen((value) => !value)}
            aria-expanded={styleMenuOpen}
            aria-haspopup="menu"
            className="flex min-h-10 sm:min-h-8 items-center gap-2 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] shadow-sm transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] cursor-pointer"
            aria-label="Change map style"
          >
            <TbMap className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" strokeWidth={1.85} />
            <span>{currentStyleLabel}</span>
            {styleMenuOpen ? (
              <TbChevronUp className="h-3.5 w-3.5 opacity-70" strokeWidth={1.85} />
            ) : (
              <TbChevronDown className="h-3.5 w-3.5 opacity-70" strokeWidth={1.85} />
            )}
          </button>

          {styleMenuOpen && (
            <div className="mt-1.5 w-44 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-1 shadow-xl">
              <button
                type="button"
                onClick={() => handleSelectStyle("auto")}
                className={`flex w-full items-center justify-between rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                  stylePref === "auto"
                    ? "bg-[var(--color-accent)]/15 font-semibold text-[var(--color-text)]"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--surface-hover)]"
                }`}
              >
                <span>Auto (Theme)</span>
                {stylePref === "auto" && (
                  <TbCheck className="h-3.5 w-3.5 text-[var(--color-accent)]" strokeWidth={2} />
                )}
              </button>

              {Object.entries(MAP_STYLES).map(([key, style]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectStyle(key)}
                  className={`flex w-full items-center justify-between rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                    stylePref === key
                      ? "bg-[var(--color-accent)]/15 font-semibold text-[var(--color-text)]"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--surface-hover)]"
                  }`}
                >
                  <span>{style.label}</span>
                  {stylePref === key && (
                    <TbCheck className="h-3.5 w-3.5 text-[var(--color-accent)]" strokeWidth={2} />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleRecenter}
          title={hasLocation ? "Re-center on live GPS coordinates" : "Re-center map view"}
          aria-label="Re-center map"
          className="inline-flex min-h-10 sm:min-h-8 items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-text)] shadow-sm transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] cursor-pointer"
        >
          <TbCompass className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" strokeWidth={1.85} />
          <span className="hidden sm:inline">Re-center</span>
        </button>
      </div>

      {/* Unpaired / No-Fix Sector Callout (keeps bottom attribution completely clear) */}
      {!hasLocation && trailPositions.length === 0 && (
        <div className="pointer-events-none absolute inset-x-3 top-14 sm:top-3 sm:inset-x-auto sm:right-14 z-[10] flex justify-start sm:justify-end">
          <div className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)]/95 px-2.5 py-1 font-mono text-xs font-semibold text-[var(--color-text-secondary)] shadow-sm">
            <TbMapPin className="h-3.5 w-3.5 text-amber-500 shrink-0" strokeWidth={1.85} />
            <span>
              Awaiting GNSS fix
              <span className="hidden sm:inline"> · Reference sector</span>
            </span>
          </div>
        </div>
      )}

      {/* Bottom-Left Minimal Legend (elevated on narrow viewports so wrapped attribution stays clear) */}
      <div className="pointer-events-none absolute bottom-14 sm:bottom-[var(--space-3)] left-[var(--space-3)] z-[10] flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)]/95 px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] shadow-sm">
          <div className="flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-[var(--map-trail-color)]" />
            <span>Trail</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[var(--map-marker-color)]" />
            <span>You</span>
          </div>
        </div>
      </div>
    </div>
  );
}
