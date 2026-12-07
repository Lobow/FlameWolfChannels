package httpapi_test

import (
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"flamewolf/channels/backend/internal/infrastructure/catalog"
	"flamewolf/channels/backend/internal/infrastructure/clock"
	"flamewolf/channels/backend/internal/infrastructure/filestore"
	"flamewolf/channels/backend/internal/infrastructure/idgen"
	"flamewolf/channels/backend/internal/infrastructure/jsonstore"
	"flamewolf/channels/backend/internal/interfaces/httpapi"
	"flamewolf/channels/backend/internal/usecase"
)

const token = "0123456789abcdef0123456789abcdef"

func newRouter(t *testing.T) http.Handler {
	t.Helper()
	log := slog.New(slog.NewTextHandler(io.Discard, nil))
	store, err := jsonstore.Open(t.TempDir(), log)
	if err != nil {
		t.Fatal(err)
	}
	acc, app := jsonstore.NewAccountRepository(store), jsonstore.NewWebAppRepository(store)
	cat := catalog.NewStatic()
	avatars, err := filestore.NewAvatarStore(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	return httpapi.NewRouter(httpapi.Services{
		Accounts: usecase.NewAccountService(acc, app, avatars, idgen.UUID{}, clock.System{}),
		WebApps:  usecase.NewWebAppService(acc, app, cat, idgen.UUID{}, clock.System{}),
		Settings: usecase.NewSettingsService(jsonstore.NewSettingsRepository(store), cat),
		Catalog:  usecase.NewCatalogService(cat, cat),
		Backup: usecase.NewBackupService(acc, app, jsonstore.NewSettingsRepository(store), jsonstore.NewWorkspaceRepository(store),
			avatars, cat, cat, clock.System{}),
	}, token, log)
}

func do(h http.Handler, method, path, body string, mutate func(*http.Request)) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, "http://127.0.0.1:1234"+path, strings.NewReader(body))
	req.Header.Set("Authorization", "Bearer "+token)
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	if mutate != nil {
		mutate(req)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func TestSecurityGuards(t *testing.T) {
	h := newRouter(t)
	cases := map[string]struct {
		mutate func(*http.Request)
		want   int
	}{
		"missing token":  {func(r *http.Request) { r.Header.Del("Authorization") }, http.StatusUnauthorized},
		"wrong token":    {func(r *http.Request) { r.Header.Set("Authorization", "Bearer x") }, http.StatusUnauthorized},
		"browser origin": {func(r *http.Request) { r.Header.Set("Origin", "https://evil.example") }, http.StatusForbidden},
		"rebinding host": {func(r *http.Request) { r.Host = "evil.example:1234" }, http.StatusMisdirectedRequest},
		"ok":             {nil, http.StatusOK},
	}
	for name, tc := range cases {
		if got := do(h, http.MethodGet, "/api/accounts", "", tc.mutate).Code; got != tc.want {
			t.Errorf("%s: got %d want %d", name, got, tc.want)
		}
	}
}

func TestCreateAccountAndApp(t *testing.T) {
	h := newRouter(t)
	rec := do(h, http.MethodPost, "/api/accounts", `{"name":"Pessoal","email":"a@gmail.com","color":"#ff6a1a"}`, nil)
	if rec.Code != http.StatusCreated {
		t.Fatalf("create account: %d %s", rec.Code, rec.Body)
	}
	if !strings.Contains(rec.Body.String(), `"partition":"persist:fwc-acc-`) {
		t.Fatalf("missing partition: %s", rec.Body)
	}
	if got := do(h, http.MethodPost, "/api/accounts", `{"name":"x","color":"#ff6a1a","admin":true}`, nil).Code; got != http.StatusUnprocessableEntity {
		t.Fatalf("unknown fields must be rejected, got %d", got)
	}
	if got := do(h, http.MethodPost, "/api/accounts", `{"name":"x","color":"#ff6a1a"}`, func(r *http.Request) {
		r.Header.Set("Content-Type", "text/plain")
	}).Code; got != http.StatusUnsupportedMediaType {
		t.Fatalf("non-JSON must be rejected, got %d", got)
	}
}
