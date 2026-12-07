package usecase

import (
	"fmt"
	"sort"
	"time"

	"flamewolf/channels/backend/internal/domain"
)

// Import limits: far above any real setup, low enough to refuse absurd files.
const (
	maxBackupAccounts = 200
	maxBackupWebApps  = 2000
)

// BackupAccount is an account together with its picture (PNG, nil when none).
type BackupAccount struct {
	Account domain.Account
	Avatar  []byte
}

// Backup is the whole user configuration: settings, accounts (with pictures)
// and web apps. It never contains sessions, cookies or passwords.
type Backup struct {
	Settings domain.Settings
	Accounts []BackupAccount
	WebApps  []domain.WebApp
}

// BackupService exports and imports the whole configuration.
type BackupService struct {
	accounts  AccountRepository
	webApps   WebAppRepository
	settings  SettingsRepository
	workspace WorkspaceRepository
	avatars   AvatarStore
	catalog   CatalogProvider
	themes    ThemeProvider
	clock     Clock
}

// NewBackupService wires the service with its ports.
func NewBackupService(
	accounts AccountRepository, webApps WebAppRepository, settings SettingsRepository, workspace WorkspaceRepository,
	avatars AvatarStore, catalog CatalogProvider, themes ThemeProvider, clock Clock,
) *BackupService {
	return &BackupService{
		accounts: accounts, webApps: webApps, settings: settings, workspace: workspace,
		avatars: avatars, catalog: catalog, themes: themes, clock: clock,
	}
}

// Export returns the current configuration.
func (s *BackupService) Export() (Backup, error) {
	settings, err := s.settings.Get()
	if err != nil {
		return Backup{}, err
	}
	accounts, err := s.accounts.List()
	if err != nil {
		return Backup{}, err
	}
	apps, err := s.webApps.List()
	if err != nil {
		return Backup{}, err
	}
	out := Backup{Settings: settings, WebApps: apps, Accounts: make([]BackupAccount, 0, len(accounts))}
	for _, a := range accounts {
		avatar, err := s.avatars.Load(a.ID)
		if err != nil {
			return Backup{}, fmt.Errorf("read picture of account %s: %w", a.ID, err)
		}
		out.Accounts = append(out.Accounts, BackupAccount{Account: a, Avatar: avatar})
	}
	return out, nil
}

// Import validates a backup and replaces the whole configuration with it.
// IDs are kept, so importing on the same computer keeps existing logins. The
// result lists the session partitions that no longer belong to anything and
// must be wiped by the desktop shell.
func (s *BackupService) Import(b Backup) (DeleteResult, error) {
	clean, err := s.validate(b)
	if err != nil {
		return DeleteResult{}, err
	}
	oldAccounts, err := s.accounts.List()
	if err != nil {
		return DeleteResult{}, err
	}
	oldApps, err := s.webApps.List()
	if err != nil {
		return DeleteResult{}, err
	}

	accounts := make([]domain.Account, len(clean.Accounts))
	for i, a := range clean.Accounts {
		accounts[i] = a.Account
	}
	if err := s.workspace.ReplaceAll(accounts, clean.WebApps, clean.Settings); err != nil {
		return DeleteResult{}, err
	}

	// Pictures: write the imported ones, drop every other one.
	kept := make(map[string]bool, len(clean.Accounts))
	for _, a := range clean.Accounts {
		kept[a.Account.ID] = true
		if len(a.Avatar) > 0 {
			err = s.avatars.Save(a.Account.ID, a.Avatar)
		} else {
			err = s.avatars.Delete(a.Account.ID)
		}
		if err != nil {
			return DeleteResult{}, fmt.Errorf("store picture of account %s: %w", a.Account.ID, err)
		}
	}
	for _, a := range oldAccounts {
		if !kept[a.ID] {
			_ = s.avatars.Delete(a.ID) // a leftover file is harmless
		}
	}
	return DeleteResult{PurgedPartitions: orphanPartitions(oldAccounts, oldApps, accounts, clean.WebApps)}, nil
}

func (s *BackupService) validate(b Backup) (Backup, error) {
	if len(b.Accounts) > maxBackupAccounts {
		return Backup{}, domain.NewValidationError("accounts", "too many accounts")
	}
	if len(b.WebApps) > maxBackupWebApps {
		return Backup{}, domain.NewValidationError("webApps", "too many web apps")
	}
	now := s.clock.Now()

	settings := b.Settings
	if !s.themes.HasTheme(settings.ThemeID) {
		settings.ThemeID = domain.DefaultThemeID // a theme removed in this version is not worth failing for
	}
	if err := settings.Validate(); err != nil {
		return Backup{}, err
	}

	accounts := append([]BackupAccount(nil), b.Accounts...)
	sort.SliceStable(accounts, func(i, j int) bool { return accounts[i].Account.Position < accounts[j].Account.Position })
	ids := make(map[string]bool, len(accounts))
	emails := make(map[string]bool, len(accounts))
	for i := range accounts {
		a := &accounts[i].Account
		if err := domain.ValidateID("accounts.id", a.ID); err != nil {
			return Backup{}, err
		}
		if ids[a.ID] {
			return Backup{}, domain.NewValidationError("accounts.id", "is duplicated")
		}
		ids[a.ID] = true
		a.Normalize()
		if err := a.Validate(); err != nil {
			return Backup{}, err
		}
		if a.Email != "" {
			if emails[a.Email] {
				return Backup{}, fmt.Errorf("an account with e-mail %q already exists: %w", a.Email, domain.ErrConflict)
			}
			emails[a.Email] = true
		}
		a.Position = i
		stamp(&a.CreatedAt, &a.UpdatedAt, now)
		if len(accounts[i].Avatar) > 0 {
			png, err := domain.NormalizeAvatar(accounts[i].Avatar)
			if err != nil {
				return Backup{}, err
			}
			accounts[i].Avatar = png
		}
	}

	apps := append([]domain.WebApp(nil), b.WebApps...)
	sort.SliceStable(apps, func(i, j int) bool { return apps[i].Position < apps[j].Position })
	appIDs := make(map[string]bool, len(apps))
	nextPos := make(map[string]int, len(accounts))
	for i := range apps {
		w := &apps[i]
		if err := domain.ValidateID("webApps.id", w.ID); err != nil {
			return Backup{}, err
		}
		if appIDs[w.ID] {
			return Backup{}, domain.NewValidationError("webApps.id", "is duplicated")
		}
		appIDs[w.ID] = true
		if !ids[w.AccountID] {
			return Backup{}, domain.NewValidationError("webApps.accountId", "refers to an account that is not in the backup")
		}
		if w.CatalogID != "" {
			if _, ok := s.catalog.FindApp(w.CatalogID); !ok {
				w.CatalogID = "" // keep the app as a custom one
			}
		}
		w.Normalize()
		if err := w.Validate(); err != nil {
			return Backup{}, err
		}
		w.Position = nextPos[w.AccountID]
		nextPos[w.AccountID]++
		stamp(&w.CreatedAt, &w.UpdatedAt, now)
	}
	return Backup{Settings: settings, Accounts: accounts, WebApps: apps}, nil
}

func stamp(created, updated *time.Time, now time.Time) {
	if created.IsZero() {
		*created = now
	}
	if updated.IsZero() {
		*updated = now
	}
}

// orphanPartitions lists the partitions used before the import and by nothing after it.
func orphanPartitions(oldAccounts []domain.Account, oldApps []domain.WebApp, accounts []domain.Account, apps []domain.WebApp) []string {
	live := make(map[string]bool)
	for _, a := range accounts {
		live[a.Partition()] = true
	}
	for _, w := range apps {
		live[w.Partition()] = true
	}
	var out []string
	seen := make(map[string]bool)
	add := func(p string) {
		if !live[p] && !seen[p] {
			seen[p] = true
			out = append(out, p)
		}
	}
	for _, a := range oldAccounts {
		add(a.Partition())
	}
	for _, w := range oldApps {
		if w.Isolated {
			add(w.Partition())
		}
	}
	return out
}
