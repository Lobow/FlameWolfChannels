package jsonstore

import (
	"slices"

	"flamewolf/channels/backend/internal/domain"
)

// AccountRepository implements usecase.AccountRepository.
type AccountRepository struct{ store *Store }

// NewAccountRepository creates the repository.
func NewAccountRepository(s *Store) *AccountRepository { return &AccountRepository{store: s} }

// List returns accounts sorted by position.
func (r *AccountRepository) List() ([]domain.Account, error) {
	var out []domain.Account
	r.store.read(func(d *document) {
		out = make([]domain.Account, 0, len(d.Accounts))
		for _, rec := range d.Accounts {
			out = append(out, accountFromRecord(rec))
		}
	})
	slices.SortStableFunc(out, func(a, b domain.Account) int { return a.Position - b.Position })
	return out, nil
}

// Get returns one account.
func (r *AccountRepository) Get(id string) (domain.Account, error) {
	var (
		out   domain.Account
		found bool
	)
	r.store.read(func(d *document) {
		if i := indexOf(d.Accounts, func(a accountRecord) bool { return a.ID == id }); i >= 0 {
			out, found = accountFromRecord(d.Accounts[i]), true
		}
	})
	if !found {
		return domain.Account{}, domain.NotFoundError("account", id)
	}
	return out, nil
}

// Save inserts or replaces an account.
func (r *AccountRepository) Save(a domain.Account) error {
	return r.store.write(func(d *document) error {
		rec := accountToRecord(a)
		if i := indexOf(d.Accounts, func(x accountRecord) bool { return x.ID == a.ID }); i >= 0 {
			d.Accounts[i] = rec
		} else {
			d.Accounts = append(d.Accounts, rec)
		}
		return nil
	})
}

// Delete removes an account.
func (r *AccountRepository) Delete(id string) error {
	return r.store.write(func(d *document) error {
		before := len(d.Accounts)
		d.Accounts = slices.DeleteFunc(d.Accounts, func(a accountRecord) bool { return a.ID == id })
		if len(d.Accounts) == before {
			return domain.NotFoundError("account", id)
		}
		return nil
	})
}

// Reorder assigns positions following ids.
func (r *AccountRepository) Reorder(ids []string) error {
	pos := positions(ids)
	return r.store.write(func(d *document) error {
		for i := range d.Accounts {
			if p, ok := pos[d.Accounts[i].ID]; ok {
				d.Accounts[i].Position = p
			}
		}
		return nil
	})
}

// WebAppRepository implements usecase.WebAppRepository.
type WebAppRepository struct{ store *Store }

// NewWebAppRepository creates the repository.
func NewWebAppRepository(s *Store) *WebAppRepository { return &WebAppRepository{store: s} }

// List returns all web apps.
func (r *WebAppRepository) List() ([]domain.WebApp, error) {
	return r.filter(func(webAppRecord) bool { return true }), nil
}

// ListByAccount returns the web apps of an account sorted by position.
func (r *WebAppRepository) ListByAccount(accountID string) ([]domain.WebApp, error) {
	return r.filter(func(w webAppRecord) bool { return w.AccountID == accountID }), nil
}

func (r *WebAppRepository) filter(keep func(webAppRecord) bool) []domain.WebApp {
	out := []domain.WebApp{}
	r.store.read(func(d *document) {
		for _, rec := range d.WebApps {
			if keep(rec) {
				out = append(out, webAppFromRecord(rec))
			}
		}
	})
	slices.SortStableFunc(out, func(a, b domain.WebApp) int { return a.Position - b.Position })
	return out
}

// Get returns one web app.
func (r *WebAppRepository) Get(id string) (domain.WebApp, error) {
	var (
		out   domain.WebApp
		found bool
	)
	r.store.read(func(d *document) {
		if i := indexOf(d.WebApps, func(w webAppRecord) bool { return w.ID == id }); i >= 0 {
			out, found = webAppFromRecord(d.WebApps[i]), true
		}
	})
	if !found {
		return domain.WebApp{}, domain.NotFoundError("web app", id)
	}
	return out, nil
}

// Save inserts or replaces a web app.
func (r *WebAppRepository) Save(w domain.WebApp) error {
	return r.store.write(func(d *document) error {
		rec := webAppToRecord(w)
		if i := indexOf(d.WebApps, func(x webAppRecord) bool { return x.ID == w.ID }); i >= 0 {
			d.WebApps[i] = rec
		} else {
			d.WebApps = append(d.WebApps, rec)
		}
		return nil
	})
}

// Delete removes a web app.
func (r *WebAppRepository) Delete(id string) error {
	return r.store.write(func(d *document) error {
		before := len(d.WebApps)
		d.WebApps = slices.DeleteFunc(d.WebApps, func(w webAppRecord) bool { return w.ID == id })
		if len(d.WebApps) == before {
			return domain.NotFoundError("web app", id)
		}
		return nil
	})
}

// DeleteByAccount removes every web app of an account.
func (r *WebAppRepository) DeleteByAccount(accountID string) error {
	return r.store.write(func(d *document) error {
		d.WebApps = slices.DeleteFunc(d.WebApps, func(w webAppRecord) bool { return w.AccountID == accountID })
		return nil
	})
}

// Reorder assigns positions to an account's web apps following ids.
func (r *WebAppRepository) Reorder(accountID string, ids []string) error {
	pos := positions(ids)
	return r.store.write(func(d *document) error {
		for i := range d.WebApps {
			if d.WebApps[i].AccountID != accountID {
				continue
			}
			if p, ok := pos[d.WebApps[i].ID]; ok {
				d.WebApps[i].Position = p
			}
		}
		return nil
	})
}

// SettingsRepository implements usecase.SettingsRepository.
type SettingsRepository struct{ store *Store }

// NewSettingsRepository creates the repository.
func NewSettingsRepository(s *Store) *SettingsRepository { return &SettingsRepository{store: s} }

// Get returns the settings.
func (r *SettingsRepository) Get() (domain.Settings, error) {
	var out domain.Settings
	r.store.read(func(d *document) { out = settingsFromRecord(d.Settings) })
	return out, nil
}

// Save replaces the settings.
func (r *SettingsRepository) Save(s domain.Settings) error {
	return r.store.write(func(d *document) error {
		d.Settings = settingsToRecord(s)
		return nil
	})
}

// --- helpers -----------------------------------------------------------------

func indexOf[T any](items []T, match func(T) bool) int {
	for i, it := range items {
		if match(it) {
			return i
		}
	}
	return -1
}

func positions(ids []string) map[string]int {
	m := make(map[string]int, len(ids))
	for i, id := range ids {
		m[id] = i
	}
	return m
}

// WorkspaceRepository implements usecase.WorkspaceRepository.
type WorkspaceRepository struct{ store *Store }

// NewWorkspaceRepository creates the repository.
func NewWorkspaceRepository(s *Store) *WorkspaceRepository { return &WorkspaceRepository{store: s} }

// ReplaceAll swaps accounts, web apps and settings in a single atomic write.
func (r *WorkspaceRepository) ReplaceAll(accounts []domain.Account, webApps []domain.WebApp, settings domain.Settings) error {
	return r.store.write(func(d *document) error {
		d.Accounts = make([]accountRecord, 0, len(accounts))
		for _, a := range accounts {
			d.Accounts = append(d.Accounts, accountToRecord(a))
		}
		d.WebApps = make([]webAppRecord, 0, len(webApps))
		for _, w := range webApps {
			d.WebApps = append(d.WebApps, webAppToRecord(w))
		}
		d.Settings = settingsToRecord(settings)
		return nil
	})
}
