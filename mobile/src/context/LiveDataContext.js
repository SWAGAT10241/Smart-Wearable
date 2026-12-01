import React, { createContext, useContext, useEffect, useState } from "react";

import {
  vitalsApi,
  environmentApi,
  locationApi,
  fallsApi,
  emergencyApi,
  WS_URL,
} from "../lib/apiClient";

import { useDevices } from "./DeviceContext";

const LiveDataContext = createContext(null);

export function LiveDataProvider({ children }) {
  const { selectedDeviceId } = useDevices();

  const [vitals, setVitals] = useState(null);
  const [environment, setEnvironment] = useState(null);
  const [location, setLocation] = useState(null);
  const [falls, setFalls] = useState([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);

  async function loadData() {
    if (!selectedDeviceId) {
      setVitals(null);
      setEnvironment(null);
      setLocation(null);
      setFalls([]);
      return;
    }

    try {
      setLoading(true);

      const [
        vitalsResponse,
        environmentResponse,
        locationResponse,
        fallsResponse,
      ] = await Promise.all([
        vitalsApi.latest(selectedDeviceId),
        environmentApi.latest(selectedDeviceId),
        locationApi.latest(selectedDeviceId),
        fallsApi.all(selectedDeviceId),
      ]);

      setVitals(vitalsResponse?.vitals || vitalsResponse || null);
      setEnvironment(environmentResponse?.environment || environmentResponse || null,);
      setLocation(locationResponse?.location || locationResponse || null);

      setFalls(
        Array.isArray(fallsResponse)
          ? fallsResponse
          : fallsResponse?.falls || [],
      );
    } catch (error) {
      console.log("Live data error:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();

    if (!selectedDeviceId) {
      return;
    }

    let socket;
    let cancelled = false;

    async function connectSocket() {
      try {
        const { ticket } = await emergencyApi.getWsTicket();
        if (!ticket || cancelled) {
          setConnected(false);
          return;
        }

        socket = new WebSocket(WS_URL, ["trailguard", `ticket.${ticket}`]);

        socket.onopen = () => {
          if (cancelled) {
            socket.close();
            return;
          }
          setConnected(true);
        };

        socket.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.deviceId && msg.deviceId !== selectedDeviceId) {
              return;
            }

            if (msg.type === "vitals" && msg.data) {
              setVitals(msg.data);
            } else if (msg.vitals) {
              setVitals(msg.vitals);
            }

            if (msg.type === "environment" && msg.data) {
              setEnvironment(msg.data);
            } else if (msg.environment) {
              setEnvironment(msg.environment);
            }

            if (msg.type === "location" && msg.data) {
              setLocation(msg.data);
            } else if (msg.location) {
              setLocation(msg.location);
            }

            if (msg.type === "fall_detected" && msg.data) {
              setFalls((current) => [msg.data, ...current]);
            } else if (msg.type === "fall_status_update" && msg.data) {
              setFalls((current) =>
                current.map((f) => (f._id === msg.data._id ? msg.data : f)),
              );
            } else if (msg.fall) {
              setFalls((current) => [msg.fall, ...current]);
            }
          } catch {}
        };

        socket.onerror = () => {
          setConnected(false);
        };

        socket.onclose = () => {
          setConnected(false);
        };
      } catch {
        setConnected(false);
      }
    }

    connectSocket();

    return () => {
      cancelled = true;
      if (socket) {
        socket.close();
      }
    };
  }, [selectedDeviceId]);

  return (
    <LiveDataContext.Provider
      value={{
        vitals,
        environment,
        location,
        falls,
        connected,
        loading,
        refresh: loadData,
      }}
    >
      {children}
    </LiveDataContext.Provider>
  );
}

export function useLiveData() {
  return useContext(LiveDataContext);
}
