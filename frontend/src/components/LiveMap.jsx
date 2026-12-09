import { useEffect, useMemo, useRef, useState } from "react";
import {
  PiCaretDown,
  PiCaretUp,
  PiCheck,
  PiMapTrifold,
} from "react-icons/pi";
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

  const [selectedStyle, setSelectedStyle] = useState(() => {
    const savedStyle = localStorage.getItem("trailguard-map-style");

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
   * Persist the user's selected map style.
   * The preference survives page navigation and reloads.
   */
  useEffect(() => {
    localStorage.setItem("trailguard-map-style", selectedStyle);
  }, [selectedStyle]);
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
          "line-color": MAP_TRAIL_LINE_COLOR,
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

    return () => {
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
   * Change map style.
   */
  const changeMapStyle = (styleName) => {
    const map = mapRef.current;

    if (!map) return;

    const style = MAP_STYLES[styleName];

    if (!style) return;

    setSelectedStyle(styleName);
    setStyleMenuOpen(false);

    map.setStyle(style.url);

    map.once("style.load", () => {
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
            "line-color": MAP_TRAIL_LINE_COLOR,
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

  return (
    <div className="relative h-full min-h-[var(--map-min-height)] w-full overflow-hidden rounded-[inherit]">
      <div ref={mapContainer} className="h-full min-h-[var(--map-min-height)] w-full" />

      {/* Standby overlay when location is acquiring */}
      {!hasLocation && (
        <div className="pointer-events-none absolute inset-0 z-[999] flex items-center justify-center bg-black/40">
          <div className="flex items-center gap-[var(--space-2)] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-[var(--space-3-5)] py-[var(--space-2)] text-xs font-semibold text-[var(--color-text)] shadow-lg">
            <span className="relative flex h-[var(--dash-range-dot-size)] w-[var(--dash-range-dot-size)]">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--status-optimal)] opacity-75" />
              <span className="relative inline-flex h-[var(--dash-range-dot-size)] w-[var(--dash-range-dot-size)] rounded-full bg-[var(--status-optimal)]" />
            </span>
            <span>Waiting for GPS fix...</span>
          </div>
        </div>
      )}

      {/* Map style selector */}
      <div className="absolute left-[var(--space-3)] top-[var(--space-3)] z-[1000]">
        <button
          type="button"
          onClick={() => setStyleMenuOpen((value) => !value)}
          className="
            flex items-center gap-[var(--space-2)]
            rounded-[var(--btn-radius)]
            border-[1.5px] border-[var(--border-strong)]
            bg-[var(--color-surface)]
            px-[var(--space-3)] py-[var(--space-2)]
            text-sm font-semibold
            text-[var(--color-text)]
            transition-colors
            hover:border-[var(--color-text)] hover:bg-[var(--color-text)] hover:text-[var(--color-bg)]
          "
          aria-label="Change map style"
        >
          <PiMapTrifold className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{MAP_STYLES[selectedStyle].label}</span>
          <span className="flex items-center opacity-70" aria-hidden="true">
            {styleMenuOpen ? (
              <PiCaretUp className="h-3.5 w-3.5" />
            ) : (
              <PiCaretDown className="h-3.5 w-3.5" />
            )}
          </span>
        </button>

        {styleMenuOpen && (
          <div
            className="
              mt-[var(--space-2)]
              w-[var(--dash-map-menu-width)]
              overflow-hidden
              rounded-[var(--radius-lg)]
              border border-[var(--color-border)]
              bg-[var(--color-surface)]
              p-[var(--space-1-5)]
              shadow-xl
            "
          >
            {Object.entries(MAP_STYLES).map(([key, style]) => (
              <button
                key={key}
                type="button"
                onClick={() => changeMapStyle(key)}
                className={`
                    flex w-full items-center
                    justify-between
                    rounded-[var(--radius-sm)]
                    px-[var(--space-3)] py-[var(--space-2-5)]
                    text-left text-sm
                    transition-colors
                    ${
                      selectedStyle === key
                        ? "bg-[var(--color-accent)]/15 text-[var(--color-text)]"
                        : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-alt)]"
                    }
                  `}
              >
                <span>{style.label}</span>

                {selectedStyle === key && (
                  <PiCheck className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Map legend */}
      <div
        className="
          absolute bottom-[var(--space-3)] left-[var(--space-3)] z-[1000]
          flex items-center gap-[var(--card-gap)]
          rounded-[var(--radius-lg)]
          border border-[var(--color-border)]
          bg-[var(--color-surface)]
          px-[var(--space-3)] py-[var(--space-2)]
          text-[length:var(--dash-badge-text-size)] font-medium
          text-[var(--color-text-secondary)]
          shadow-md
        "
      >
        <div className="flex items-center gap-[var(--space-1-5)]">
          <span className="h-[var(--space-2-5)] w-[var(--space-2-5)] rounded-full bg-[var(--map-trail-color)]" />
          Trail
        </div>

        <div className="flex items-center gap-[var(--space-1-5)]">
          <span className="h-[var(--space-2)] w-5 border-t-2 border-dashed border-[var(--text-muted)]" />
          Path
        </div>

        <div className="flex items-center gap-[var(--space-1-5)]">
          <span className="h-[var(--space-2-5)] w-[var(--space-2-5)] rounded-full bg-[var(--map-marker-color)]" />
          You
        </div>
      </div>
    </div>
  );
}
