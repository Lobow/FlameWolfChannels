// Package config loads the runtime configuration from the environment.
// The desktop shell is the only expected launcher and passes every value.
package config

import (
	"errors"
	"fmt"
	"net"
	"os"
	"strconv"
)

// Config is the backend runtime configuration.
type Config struct {
	Host     string
	Port     int
	DataDir  string
	APIToken string
	LogLevel string
}

// MinTokenLength is the minimum accepted size of the shared secret.
const MinTokenLength = 32

// Load reads and validates the configuration.
func Load() (Config, error) {
	cfg := Config{
		Host:     getenv("FWC_HOST", "127.0.0.1"),
		DataDir:  os.Getenv("FWC_DATA_DIR"),
		APIToken: os.Getenv("FWC_API_TOKEN"),
		LogLevel: getenv("FWC_LOG_LEVEL", "info"),
	}
	port, err := strconv.Atoi(getenv("FWC_PORT", "0"))
	if err != nil || port < 0 || port > 65535 {
		return Config{}, errors.New("config: FWC_PORT must be a valid port (0 = random)")
	}
	cfg.Port = port

	// Defense in depth: the API must never be reachable from the network.
	if ip := net.ParseIP(cfg.Host); ip == nil || !ip.IsLoopback() {
		return Config{}, fmt.Errorf("config: FWC_HOST %q must be a loopback address", cfg.Host)
	}
	if cfg.DataDir == "" {
		return Config{}, errors.New("config: FWC_DATA_DIR is required")
	}
	if len(cfg.APIToken) < MinTokenLength {
		return Config{}, fmt.Errorf("config: FWC_API_TOKEN must have at least %d characters", MinTokenLength)
	}
	return cfg, nil
}

func getenv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
