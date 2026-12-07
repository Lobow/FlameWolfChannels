package usecase_test

import (
	"bytes"
	"errors"
	"fmt"
	"image"
	"image/png"
	"os"
	"path/filepath"
	"testing"
	"time"

	"flamewolf/channels/backend/internal/domain"
	"flamewolf/channels/backend/internal/infrastructure/catalog"
	"flamewolf/channels/backend/internal/infrastructure/filestore"
	"flamewolf/channels/backend/internal/infrastructure/jsonstore"
	"flamewolf/channels/backend/internal/usecase"
	"io"
	"log/slog"
)

type seqIDs struct{ n int }

func (s *seqIDs) NewID() string {
	s.n++
	return fmt.Sprintf("0000000%d-0000-4000-8000-000000000000", s.n)
}

type fixedClock struct{}

func (fixedClock) Now() time.Time { return time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC) }

type fixture struct {
	accounts *usecase.AccountService
	webApps  *usecase.WebAppService
	settings *usecase.SettingsService
}

func newFixture(t *testing.T) fixture {
	t.Helper()
	store, err := jsonstore.Open(t.TempDir(), slog.New(slog.NewTextHandler(io.Discard, nil)))
	if err != nil {
		t.Fatal(err)
	}
	accRepo, appRepo := jsonstore.NewAccountRepository(store), jsonstore.NewWebAppRepository(store)
	cat, ids := catalog.NewStatic(), &seqIDs{}
	avatars, err := filestore.NewAvatarStore(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	return fixture{
		accounts: usecase.NewAccountService(accRepo, appRepo, avatars, ids, fixedClock{}),
		webApps:  usecase.NewWebAppService(accRepo, appRepo, cat, ids, fixedClock{}),
		settings: usecase.NewSettingsService(jsonstore.NewSettingsRepository(store), cat),
	}
}

func TestCreateAccountValidates(t *testing.T) {
	f := newFixture(t)
	if _, err := f.accounts.Create(usecase.AccountInput{Name: " ", Color: "#ff0000"}); !errors.Is(err, domain.ErrValidation) {
		t.Fatalf("expected validation error, got %v", err)
	}
	if _, err := f.accounts.Create(usecase.AccountInput{Name: "Work", Color: "red"}); !errors.Is(err, domain.ErrValidation) {
		t.Fatalf("expected validation error for color, got %v", err)
	}
}

func TestDuplicateEmailConflicts(t *testing.T) {
	f := newFixture(t)
	in := usecase.AccountInput{Name: "A", Email: "me@gmail.com", Color: "#ff6a1a"}
	if _, err := f.accounts.Create(in); err != nil {
		t.Fatal(err)
	}
	in.Email = "ME@gmail.com"
	if _, err := f.accounts.Create(in); !errors.Is(err, domain.ErrConflict) {
		t.Fatalf("expected conflict, got %v", err)
	}
}

func TestWebAppPartitions(t *testing.T) {
	f := newFixture(t)
	acc, err := f.accounts.Create(usecase.AccountInput{Name: "Personal", Color: "#ff6a1a"})
	if err != nil {
		t.Fatal(err)
	}
	shared, err := f.webApps.Create(acc.ID, usecase.WebAppInput{CatalogID: "gmail"})
	if err != nil {
		t.Fatal(err)
	}
	if shared.Partition() != acc.Partition() || shared.URL != "https://mail.google.com/" {
		t.Fatalf("shared app should use the account partition: %+v", shared)
	}
	isolated, err := f.webApps.Create(acc.ID, usecase.WebAppInput{CatalogID: "whatsapp", Isolated: true})
	if err != nil {
		t.Fatal(err)
	}
	if isolated.Partition() == acc.Partition() {
		t.Fatal("isolated app must have its own partition")
	}

	res, err := f.accounts.Delete(acc.ID)
	if err != nil {
		t.Fatal(err)
	}
	if len(res.PurgedPartitions) != 2 {
		t.Fatalf("expected 2 partitions to purge, got %v", res.PurgedPartitions)
	}
	if apps, _ := f.webApps.ListAll(); len(apps) != 0 {
		t.Fatalf("cascade delete failed: %v", apps)
	}
}

func TestRejectsInsecureURL(t *testing.T) {
	f := newFixture(t)
	acc, _ := f.accounts.Create(usecase.AccountInput{Name: "A", Color: "#ff6a1a"})
	for _, u := range []string{"http://example.com", "javascript:alert(1)", "file:///etc/passwd", "https://user:pw@x.com"} {
		if _, err := f.webApps.Create(acc.ID, usecase.WebAppInput{Name: "x", URL: u}); !errors.Is(err, domain.ErrValidation) {
			t.Errorf("url %q should be rejected, got %v", u, err)
		}
	}
}

func TestReorderRequiresPermutation(t *testing.T) {
	f := newFixture(t)
	a, _ := f.accounts.Create(usecase.AccountInput{Name: "A", Color: "#ff6a1a"})
	b, _ := f.accounts.Create(usecase.AccountInput{Name: "B", Color: "#ff6a1a"})
	if err := f.accounts.Reorder([]string{a.ID}); !errors.Is(err, domain.ErrValidation) {
		t.Fatalf("expected validation error, got %v", err)
	}
	if err := f.accounts.Reorder([]string{b.ID, a.ID}); err != nil {
		t.Fatal(err)
	}
	list, _ := f.accounts.List()
	if list[0].ID != b.ID {
		t.Fatal("reorder not applied")
	}
}

func TestSettingsRejectUnknownTheme(t *testing.T) {
	f := newFixture(t)
	s := domain.DefaultSettings()
	s.ThemeID = "nope"
	if _, err := f.settings.Update(s); !errors.Is(err, domain.ErrValidation) {
		t.Fatalf("expected validation error, got %v", err)
	}
	s.ThemeID = "midnight"
	if _, err := f.settings.Update(s); err != nil {
		t.Fatal(err)
	}
}

func TestAccountAvatarFiles(t *testing.T) {
	dir := t.TempDir()
	avatars, err := filestore.NewAvatarStore(dir)
	if err != nil {
		t.Fatal(err)
	}
	store, err := jsonstore.Open(dir, slog.New(slog.NewTextHandler(io.Discard, nil)))
	if err != nil {
		t.Fatal(err)
	}
	svc := usecase.NewAccountService(jsonstore.NewAccountRepository(store), jsonstore.NewWebAppRepository(store), avatars, &seqIDs{}, fixedClock{})
	acc, err := svc.Create(usecase.AccountInput{Name: "Personal", Color: "#ff6a1a"})
	if err != nil {
		t.Fatal(err)
	}

	if _, err := svc.SetAvatar(acc.ID, []byte("not a png")); !errors.Is(err, domain.ErrValidation) {
		t.Fatalf("expected validation error, got %v", err)
	}
	var buf bytes.Buffer
	_ = png.Encode(&buf, image.NewNRGBA(image.Rect(0, 0, 4, 4)))
	payload := append(buf.Bytes(), []byte("<script>trailing junk</script>")...)
	if _, err := svc.SetAvatar(acc.ID, payload); err != nil {
		t.Fatal(err)
	}
	file := filepath.Join(dir, "avatars", acc.ID+".png")
	stored, err := os.ReadFile(file)
	if err != nil {
		t.Fatalf("avatar must be stored next to the database: %v", err)
	}
	if bytes.Contains(stored, []byte("<script>")) {
		t.Fatalf("avatar must be re-encoded, trailing bytes kept")
	}
	if info, _ := os.Stat(file); info.Mode().Perm() != 0o600 {
		t.Fatalf("avatar must be owner-only, got %v", info.Mode().Perm())
	}

	if _, err := svc.Delete(acc.ID); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(file); !os.IsNotExist(err) {
		t.Fatalf("deleting the account must delete its avatar, stat err = %v", err)
	}
}

func TestSettingsLanguage(t *testing.T) {
	f := newFixture(t)
	s, err := f.settings.Get()
	if err != nil {
		t.Fatal(err)
	}
	if s.Language != domain.LanguageSystem {
		t.Fatalf("default language must follow the system, got %q", s.Language)
	}
	for _, lang := range []string{"pt-BR", "en-US", domain.LanguageSystem} {
		s.Language = lang
		if _, err := f.settings.Update(s); err != nil {
			t.Fatalf("%s must be accepted: %v", lang, err)
		}
	}
	s.Language = "fr-FR"
	if _, err := f.settings.Update(s); !errors.Is(err, domain.ErrValidation) {
		t.Fatalf("unsupported language must be rejected, got %v", err)
	}
}
