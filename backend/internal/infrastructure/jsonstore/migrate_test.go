package jsonstore

import (
	"io"
	"log/slog"
	"os"
	"path/filepath"
	"testing"
)

func TestMigrateV1EnablesExistingAccounts(t *testing.T) {
	dir := t.TempDir()
	v1 := `{"schemaVersion":1,"accounts":[{"id":"aaaaaaaa-0000-4000-8000-000000000001","name":"A","color":"#ff6a1a","position":0,
	"createdAt":"2026-01-01T00:00:00Z","updatedAt":"2026-01-01T00:00:00Z"}],"webApps":[],
	"settings":{"themeId":"graphite","language":"system","webAppsAppearance":"light"}}`
	if err := os.WriteFile(filepath.Join(dir, fileName), []byte(v1), 0o600); err != nil {
		t.Fatal(err)
	}
	s, err := Open(dir, slog.New(slog.NewTextHandler(io.Discard, nil)))
	if err != nil {
		t.Fatal(err)
	}
	accounts, err := NewAccountRepository(s).List()
	if err != nil {
		t.Fatal(err)
	}
	if len(accounts) != 1 || !accounts[0].Enabled || !accounts[0].NotificationsEnabled || accounts[0].Muted {
		t.Fatalf("migrated account: %+v", accounts)
	}
	if s.doc.SchemaVersion != schemaVersion {
		t.Fatalf("schema version %d", s.doc.SchemaVersion)
	}
}
