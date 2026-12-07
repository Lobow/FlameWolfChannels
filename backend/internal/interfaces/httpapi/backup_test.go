package httpapi_test

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"
)

type accountJSON struct {
	ID                   string `json:"id"`
	Name                 string `json:"name"`
	Partition            string `json:"partition"`
	Muted                bool   `json:"muted"`
	NotificationsEnabled bool   `json:"notificationsEnabled"`
	Enabled              bool   `json:"enabled"`
	Avatar               string `json:"avatar"`
}

func decode[T any](t *testing.T, body string) T {
	t.Helper()
	var v T
	if err := json.Unmarshal([]byte(body), &v); err != nil {
		t.Fatalf("decode %q: %v", body, err)
	}
	return v
}

func TestAccountSwitches(t *testing.T) {
	h := newRouter(t)
	rec := do(h, http.MethodPost, "/api/accounts", `{"name":"Pessoal","email":"","color":"#ff6a1a"}`, nil)
	acc := decode[accountJSON](t, rec.Body.String())
	if acc.Muted || !acc.NotificationsEnabled || !acc.Enabled {
		t.Fatalf("new account defaults: %+v", acc)
	}
	rec = do(h, http.MethodPatch, "/api/accounts/"+acc.ID, `{"muted":true,"enabled":false}`, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("patch: %d %s", rec.Code, rec.Body)
	}
	got := decode[accountJSON](t, rec.Body.String())
	if !got.Muted || got.Enabled || !got.NotificationsEnabled {
		t.Fatalf("patched account: %+v", got)
	}
	// Editing name/color keeps the switches.
	rec = do(h, http.MethodPut, "/api/accounts/"+acc.ID, `{"name":"Casa","email":"","color":"#43a047"}`, nil)
	got = decode[accountJSON](t, rec.Body.String())
	if got.Name != "Casa" || !got.Muted || got.Enabled {
		t.Fatalf("update lost switches: %+v", got)
	}
	if rec := do(h, http.MethodPatch, "/api/accounts/"+acc.ID, `{"bogus":true}`, nil); rec.Code != http.StatusUnprocessableEntity {
		t.Fatalf("unknown field: %d", rec.Code)
	}
}

func TestBackupRoundTrip(t *testing.T) {
	src := newRouter(t)
	acc := decode[accountJSON](t, do(src, http.MethodPost, "/api/accounts", `{"name":"Trabalho","email":"w@x.com","color":"#1e88e5"}`, nil).Body.String())
	do(src, http.MethodPut, "/api/accounts/"+acc.ID+"/avatar", avatarBody(noisyPNG(t, 64)), nil)
	do(src, http.MethodPatch, "/api/accounts/"+acc.ID, `{"notificationsEnabled":false}`, nil)
	do(src, http.MethodPost, "/api/accounts/"+acc.ID+"/webapps", `{"catalogId":"gmail","isolated":false}`, nil)
	do(src, http.MethodPost, "/api/accounts/"+acc.ID+"/webapps", `{"name":"Wiki","url":"https://wiki.example.com","color":"#123456","isolated":true}`, nil)
	do(src, http.MethodPut, "/api/settings", `{"themeId":"flame-wolf","language":"en-US","doNotDisturb":true,"compactSidebar":true,"startMinimized":false,"minimizeToTray":true,"lazyLoadApps":true,"webAppsAppearance":"dark"}`, nil)

	exported := do(src, http.MethodGet, "/api/backup", "", nil)
	if exported.Code != http.StatusOK {
		t.Fatalf("export: %d %s", exported.Code, exported.Body)
	}
	backup := exported.Body.String()
	if !strings.Contains(backup, `"format":"flame-wolf-channels-backup"`) || !strings.Contains(backup, "data:image/png;base64,") {
		t.Fatalf("export content: %s", backup[:200])
	}

	// Import into a different installation that already has another account.
	dst := newRouter(t)
	old := decode[accountJSON](t, do(dst, http.MethodPost, "/api/accounts", `{"name":"Velha","email":"","color":"#ff6a1a"}`, nil).Body.String())
	rec := do(dst, http.MethodPost, "/api/backup", backup, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("import: %d %s", rec.Code, rec.Body)
	}
	purged := decode[struct {
		PurgedPartitions []string `json:"purgedPartitions"`
	}](t, rec.Body.String())
	if len(purged.PurgedPartitions) != 1 || purged.PurgedPartitions[0] != old.Partition {
		t.Fatalf("purged: %v want [%s]", purged.PurgedPartitions, old.Partition)
	}

	accounts := decode[[]accountJSON](t, do(dst, http.MethodGet, "/api/accounts", "", nil).Body.String())
	if len(accounts) != 1 || accounts[0].ID != acc.ID || accounts[0].NotificationsEnabled || accounts[0].Avatar == "" {
		t.Fatalf("imported accounts: %+v", accounts)
	}
	apps := do(dst, http.MethodGet, "/api/webapps", "", nil).Body.String()
	if strings.Count(apps, `"id"`) != 2 || !strings.Contains(apps, "wiki.example.com") {
		t.Fatalf("imported apps: %s", apps)
	}
	settings := do(dst, http.MethodGet, "/api/settings", "", nil).Body.String()
	if !strings.Contains(settings, `"language":"en-US"`) || !strings.Contains(settings, `"doNotDisturb":true`) {
		t.Fatalf("imported settings: %s", settings)
	}
}

func TestBackupImportRejectsBadFiles(t *testing.T) {
	h := newRouter(t)
	acc := decode[accountJSON](t, do(h, http.MethodPost, "/api/accounts", `{"name":"Fica","email":"","color":"#ff6a1a"}`, nil).Body.String())
	settings := `{"themeId":"graphite","language":"system","doNotDisturb":false,"compactSidebar":false,"startMinimized":false,"minimizeToTray":true,"lazyLoadApps":true,"webAppsAppearance":"light"}`
	account := `{"id":"aaaaaaaa-0000-4000-8000-000000000001","name":"A","email":"","color":"#ff6a1a","position":0,"muted":false,"notificationsEnabled":true,"enabled":true,"createdAt":"2026-01-01T00:00:00Z","updatedAt":"2026-01-01T00:00:00Z","avatar":""}`
	cases := map[string]string{
		"not a backup":   `{"format":"other","version":1,"exportedAt":"2026-01-01T00:00:00Z","settings":` + settings + `,"accounts":[],"webApps":[]}`,
		"future version": `{"format":"flame-wolf-channels-backup","version":99,"exportedAt":"2026-01-01T00:00:00Z","settings":` + settings + `,"accounts":[],"webApps":[]}`,
		"duplicate id":   `{"format":"flame-wolf-channels-backup","version":1,"exportedAt":"2026-01-01T00:00:00Z","settings":` + settings + `,"accounts":[` + account + `,` + account + `],"webApps":[]}`,
		"orphan app": `{"format":"flame-wolf-channels-backup","version":1,"exportedAt":"2026-01-01T00:00:00Z","settings":` + settings + `,"accounts":[],"webApps":[` +
			`{"id":"bbbbbbbb-0000-4000-8000-000000000001","accountId":"cccccccc-0000-4000-8000-000000000001","catalogId":"","name":"X","url":"https://x.example.com","color":"#123456","isolated":false,"muted":false,"notificationsEnabled":true,"enabled":true,"position":0,"createdAt":"2026-01-01T00:00:00Z","updatedAt":"2026-01-01T00:00:00Z"}]}`,
		"javascript url": `{"format":"flame-wolf-channels-backup","version":1,"exportedAt":"2026-01-01T00:00:00Z","settings":` + settings + `,"accounts":[` + account + `],"webApps":[` +
			`{"id":"bbbbbbbb-0000-4000-8000-000000000001","accountId":"aaaaaaaa-0000-4000-8000-000000000001","catalogId":"","name":"X","url":"javascript:alert(1)","color":"#123456","isolated":false,"muted":false,"notificationsEnabled":true,"enabled":true,"position":0,"createdAt":"2026-01-01T00:00:00Z","updatedAt":"2026-01-01T00:00:00Z"}]}`,
	}
	for name, body := range cases {
		if rec := do(h, http.MethodPost, "/api/backup", body, nil); rec.Code != http.StatusUnprocessableEntity {
			t.Errorf("%s: got %d %s", name, rec.Code, rec.Body)
		}
	}
	// Nothing was replaced by the rejected files.
	accounts := decode[[]accountJSON](t, do(h, http.MethodGet, "/api/accounts", "", nil).Body.String())
	if len(accounts) != 1 || accounts[0].ID != acc.ID {
		t.Fatalf("accounts changed: %+v", accounts)
	}
}
