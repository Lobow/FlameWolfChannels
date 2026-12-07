// Package httpapi is the HTTP delivery adapter. It translates HTTP requests
// into use case calls and use case results into JSON responses.
package httpapi

import (
	"log/slog"
	"net/http"
	"strings"
	"time"

	"flamewolf/channels/backend/internal/usecase"
)

const (
	maxBodyBytes       = 64 << 10 // 64 KiB is plenty for any JSON payload of this API...
	maxAvatarBodyBytes = 1 << 20  // ...except an account picture (base64 PNG)...
	maxImportBodyBytes = 32 << 20 // ...and an imported backup (pictures included).
)

// Services groups the use cases the router depends on.
type Services struct {
	Accounts *usecase.AccountService
	WebApps  *usecase.WebAppService
	Settings *usecase.SettingsService
	Catalog  *usecase.CatalogService
	Backup   *usecase.BackupService
}

// NewRouter builds the HTTP handler with every route and middleware.
func NewRouter(svc Services, token string, log *slog.Logger) http.Handler {
	accounts := &AccountHandler{svc: svc.Accounts, log: log}
	webApps := &WebAppHandler{svc: svc.WebApps, log: log}
	settings := &SettingsHandler{settings: svc.Settings, catalog: svc.Catalog, log: log}
	backup := &BackupHandler{svc: svc.Backup, now: time.Now, log: log}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", health)

	mux.HandleFunc("GET /api/accounts", accounts.list)
	mux.HandleFunc("POST /api/accounts", accounts.create)
	mux.HandleFunc("PUT /api/accounts/order", accounts.reorder)
	mux.HandleFunc("GET /api/accounts/{id}", accounts.get)
	mux.HandleFunc("PUT /api/accounts/{id}", accounts.update)
	mux.HandleFunc("PATCH /api/accounts/{id}", accounts.patch)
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

	mux.HandleFunc("GET /api/backup", backup.export)
	mux.HandleFunc("POST /api/backup", backup.importBackup)

	return chain(mux,
		recoverer(log),
		requestLogger(log),
		securityHeaders,
		loopbackHost,
		rejectBrowserOrigins,
		bearerAuth(token),
		limitBody(bodyLimit),
	)
}

// bodyLimit returns the request body cap for a route.
func bodyLimit(r *http.Request) int64 {
	switch {
	case r.Method == http.MethodPut && strings.HasSuffix(r.URL.Path, "/avatar"):
		return maxAvatarBodyBytes
	case r.Method == http.MethodPost && r.URL.Path == "/api/backup":
		return maxImportBodyBytes
	default:
		return maxBodyBytes
	}
}
