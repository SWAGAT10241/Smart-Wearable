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
import { recordTelemetrySample } from "../lib/localTelemetryBuffer";

const LiveDataContext = createContext(null);

export function LiveDataProvider({ children }) {
  const { selectedDeviceId } = useDevices();

  const [vitals, setVitals] = useState(null);
  const [environment, setEnvironment] = useState(null);
  const [location, setLocation] = useState(null);
  const [falls, setFalls] = useState([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [historyShareRequestVersion, setHistoryShareRequestVersion] = useState(0);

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
            const message = JSON.parse(event.data);
            if (
              message?.deviceId &&
              String(message.deviceId).toUpperCase() !==
                String(selectedDeviceId).toUpperCase()
            ) {
              return;
            }

            if (message?.type === "vitals" && message.data) {
              setVitals(message.data);
              recordTelemetrySample(selectedDeviceId, "vitals", message.data);
            } else if (message?.type === "environment" && message.data) {
              setEnvironment(message.data);
              recordTelemetrySample(
                selectedDeviceId,
                "environment",
                message.data,
              );
            } else if (message?.type === "location" && message.data) {
              setLocation(message.data);
              recordTelemetrySample(
                selectedDeviceId,
                "locations",
                message.data,
              );
            } else if (message?.type === "fall_detected" && message.data) {
              setFalls((current) => [message.data, ...current]);
            } else if (message?.type === "fall_status_update" && message.data) {
              setFalls((current) =>
                current.map((item) =>
                  item._id === message.data._id ? message.data : item,
                ),
              );
            } else if (message?.type === "history_share_requested") {
              setHistoryShareRequestVersion((v) => v + 1);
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
        historyShareRequestVersion,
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
