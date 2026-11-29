package udp

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"net"

	"github.com/SWAGAT10241/Smart-Wearable/services/gateway-go/internal/telemetry"
	"github.com/SWAGAT10241/Smart-Wearable/services/gateway-go/internal/ws"
)

// LoRaListener listens on UDP for forward basecamp LoRa packet relays.
type LoRaListener struct {
	port int
	hub  *ws.Hub
}

// NewLoRaListener initializes the UDP listener.
func NewLoRaListener(port int, hub *ws.Hub) *LoRaListener {
	return &LoRaListener{
		port: port,
		hub:  hub,
	}
}

// Start binds to the UDP port and processes incoming LoRa datagram bursts.
func (l *LoRaListener) Start(ctx context.Context) error {
	addr := fmt.Sprintf("0.0.0.0:%d", l.port)
	conn, err := net.ListenPacket("udp", addr)
	if err != nil {
		return fmt.Errorf("failed to bind LoRa UDP listener on %s: %w", addr, err)
	}
	defer conn.Close()

	slog.Info("udp_listener_started", "port", l.port)

	go func() {
		<-ctx.Done()
		_ = conn.Close()
	}()

	buf := make([]byte, 2048)
	for {
		n, _, err := conn.ReadFrom(buf)
		if err != nil {
			select {
			case <-ctx.Done():
				return nil
			default:
				slog.Warn("udp_read_failed", "error_type", fmt.Sprintf("%T", err))
				continue
			}
		}

		// Parse incoming LoRa telemetry packet
		var frame telemetry.TelemetryFrame
		if err := json.Unmarshal(buf[:n], &frame); err != nil {
			slog.Warn("udp_packet_rejected", "packet_size", n, "error_type", fmt.Sprintf("%T", err))
			continue
		}

		if err := frame.Validate(); err != nil {
			slog.Warn("udp_frame_rejected", "error_type", fmt.Sprintf("%T", err))
			continue
		}

		slog.Info("udp_telemetry_accepted", "packet_size", n)

		// Inject directly into WebSocket Hub & Redis bus
		l.hub.Incoming <- &frame
	}
}
