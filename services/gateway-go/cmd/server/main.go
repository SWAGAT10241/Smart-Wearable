package main

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/SWAGAT10241/Smart-Wearable/services/gateway-go/internal/auth"
	"github.com/SWAGAT10241/Smart-Wearable/services/gateway-go/internal/bus"
	"github.com/SWAGAT10241/Smart-Wearable/services/gateway-go/internal/config"
	"github.com/SWAGAT10241/Smart-Wearable/services/gateway-go/internal/udp"
	"github.com/SWAGAT10241/Smart-Wearable/services/gateway-go/internal/ws"
)

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))
	cfg := config.Load()
	slog.Info("gateway_starting", "http_port", cfg.Port, "udp_port", cfg.UDPPort)

	eventBus, err := bus.NewEventBus(cfg.RedisAddr, cfg.RedisPassword)
	if err != nil {
		slog.Error("redis_connection_failed", "error_type", fmt.Sprintf("%T", err))
	}

	validator := auth.NewValidator(nil, cfg.NodeAPIURL)
	hub := ws.NewHub(eventBus, validator)
	go hub.Run(context.Background())

	udpListener := udp.NewLoRaListener(cfg.UDPPort, hub)
	go udpListener.Start(context.Background())

	mux := http.NewServeMux()
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"healthy","tier":"gateway-go"}`))
	})
	mux.HandleFunc("/ws/live", hub.ServeWS)

	server := &http.Server{
		Addr:    fmt.Sprintf(":%d", cfg.Port),
		Handler: mux,
	}

	go func() {
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			slog.Error("http_server_failed", "error_type", fmt.Sprintf("%T", err))
			os.Exit(1)
		}
	}()

	sig := make(chan os.Signal, 1)
	signal.Notify(sig, os.Interrupt, syscall.SIGTERM)
	<-sig

	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	server.Shutdown(ctx)
	slog.Info("gateway_stopped")
}
