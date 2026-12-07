// Package httpapi is the HTTP delivery adapter. It translates HTTP requests
// into use case calls and use case results into JSON responses.
package httpapi

import (
	"log/slog"
	"net/http"

	"flamewolf/channels/backend/internal/usecase"
)

const (
	maxBodyBytes       = 64 << 10 // 64 KiB is plenty for any JSON payload of this API...
	maxAvatarBodyBytes = 1 << 20  // ...except an account picture (base64 PNG).
)

// Services groups the use cases the router depends on.
type Services struct {
	Accounts *usecase.AccountService
	WebApps  *usecase.WebAppService
	Settings *usecase.SettingsService
	Catalog  *usecase.CatalogService
}

// NewRouter builds the HTTP handler with every route and middleware.
func NewRouter(svc Services, token string, log *slog.Logger) http.Handler {
	accounts := &AccountHandler{svc: svc.Accounts, log: log}
	webApps := &WebAppHandler{svc: svc.WebApps, log: log}
	settings := &SettingsHandler{settings: svc.Settings, catalog: svc.Catalog, log: log}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", health)

	mux.HandleFunc("GET /api/accounts", accounts.list)
	mux.HandleFunc("POST /api/accounts", accounts.create)
	mux.HandleFunc("PUT /api/accounts/order", accounts.reorder)
	mux.HandleFunc("GET /api/accounts/{id}", accounts.get)
	mux.HandleFunc("PUT /api/accounts/{id}", accounts.update)
	mux.HandleFunc("DELETE /api/accounts/{id}", accounts.delete)
	mux.HandleFunc("PUT /api/accounts/{id}/avatar", accounts.setAvatar)
	mux.HandleFunc("DELETE /api/accounts/{id}/avatar", accounts.removeAvatar)

	mux.HandleFunc("GET /api/accounts/{id}/webapps", webApps.listByAccount)
	mux.HandleFunc("POST /api/accounts/{id}/webapps", webApps.create)
	mux.HandleFunc("PUT /api/accounts/{id}/webapps/order", webApps.reorder)
	mux.HandleFunc("GET /api/webapps", webApps.listAll)
	mux.HandleFunc("PATCH /api/webapps/{id}", webApps.update)
	mux.HandleFunc("DELETE /api/webapps/{id}", webApps.delete)

	mux.HandleFunc("GET /api/settings", settings.get)
	mux.HandleFunc("PUT /api/settings", settings.update)
	mux.HandleFunc("GET /api/catalog/apps", settings.apps)
	mux.HandleFunc("GET /api/catalog/themes", settings.themes)

	return chain(mux,
		recoverer(log),
		requestLogger(log),
		securityHeaders,
		loopbackHost,
		rejectBrowserOrigins,
		bearerAuth(token),
		limitBody(maxBodyBytes, maxAvatarBodyBytes),
	)
}
