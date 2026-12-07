// Command server is the Flame Wolf Channels local backend. It is launched by
// the Electron shell, listens on loopback only and stores data in a JSON file.
//
// This file is the composition root: the only place where concrete
// implementations are wired to the use cases.
package main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"syscall"
	"time"

	"flamewolf/channels/backend/internal/config"
	"flamewolf/channels/backend/internal/infrastructure/catalog"
	"flamewolf/channels/backend/internal/infrastructure/clock"
	"flamewolf/channels/backend/internal/infrastructure/filestore"
	"flamewolf/channels/backend/internal/infrastructure/idgen"
	"flamewolf/channels/backend/internal/infrastructure/jsonstore"
	"flamewolf/channels/backend/internal/interfaces/httpapi"
	"flamewolf/channels/backend/internal/usecase"
)

func main() {
	if err := run(); err != nil {
		slog.Error("backend stopped", "err", err)
		os.Exit(1)
	}
}

func run() error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	log := newLogger(cfg.LogLevel)

	store, err := jsonstore.Open(cfg.DataDir, log)
	if err != nil {
		return err
	}

	avatars, err := filestore.NewAvatarStore(cfg.DataDir)
	if err != nil {
		return err
	}

	// Adapters
	accountRepo := jsonstore.NewAccountRepository(store)
	webAppRepo := jsonstore.NewWebAppRepository(store)
	settingsRepo := jsonstore.NewSettingsRepository(store)
	static := catalog.NewStatic()
	ids, clk := idgen.UUID{}, clock.System{}

	// Use cases
	services := httpapi.Services{
		Accounts: usecase.NewAccountService(accountRepo, webAppRepo, avatars, ids, clk),
		WebApps:  usecase.NewWebAppService(accountRepo, webAppRepo, static, ids, clk),
		Settings: usecase.NewSettingsService(settingsRepo, static),
		Catalog:  usecase.NewCatalogService(static, static),
		Backup: usecase.NewBackupService(accountRepo, webAppRepo, settingsRepo, jsonstore.NewWorkspaceRepository(store),
			avatars, static, static, clk),
	}

	listener, err := net.Listen("tcp", net.JoinHostPort(cfg.Host, strconv.Itoa(cfg.Port)))
	if err != nil {
		return err
	}
	server := &http.Server{
		Handler:           httpapi.NewRouter(services, cfg.APIToken, log),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    16 << 10,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	go shutdownWhenParentExits(stop)

	serveErr := make(chan error, 1)
	go func() { serveErr <- server.Serve(listener) }()

	announceReady(listener.Addr().(*net.TCPAddr).Port)
	log.Info("backend listening", "addr", listener.Addr().String(), "db", store.Path(), "avatars", avatars.Dir())

	select {
	case <-ctx.Done():
	case err := <-serveErr:
		if !errors.Is(err, http.ErrServerClosed) {
			return err
		}
	}
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	return server.Shutdown(shutdownCtx)
}

// announceReady writes a single JSON line on stdout so the Electron shell can
// discover the random port. stdout is reserved for this handshake; logs go to stderr.
func announceReady(port int) {
	_ = json.NewEncoder(os.Stdout).Encode(map[string]any{"event": "ready", "port": port})
}

// shutdownWhenParentExits stops the server when stdin is closed, which
// happens when the Electron process exits (even if it crashes).
func shutdownWhenParentExits(stop context.CancelFunc) {
	_, _ = io.Copy(io.Discard, os.Stdin)
	stop()
}

func newLogger(level string) *slog.Logger {
	var lvl slog.Level
	if err := lvl.UnmarshalText([]byte(level)); err != nil {
		lvl = slog.LevelInfo
	}
	return slog.New(slog.NewJSONHandler(os.Stderr, &slog.HandlerOptions{Level: lvl}))
}
