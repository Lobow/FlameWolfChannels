// Package usecase holds the application business rules. It depends only on
// the domain and declares the ports (interfaces) that outer layers implement
// (Dependency Inversion Principle).
package usecase

import (
	"time"

	"flamewolf/channels/backend/internal/domain"
)

// AccountRepository persists accounts.
type AccountRepository interface {
	List() ([]domain.Account, error)
	Get(id string) (domain.Account, error)
	Save(account domain.Account) error
	Delete(id string) error
	Reorder(ids []string) error
}

// WebAppRepository persists web apps.
type WebAppRepository interface {
	List() ([]domain.WebApp, error)
	ListByAccount(accountID string) ([]domain.WebApp, error)
	Get(id string) (domain.WebApp, error)
	Save(app domain.WebApp) error
	Delete(id string) error
	DeleteByAccount(accountID string) error
	Reorder(accountID string, ids []string) error
}

// SettingsRepository persists the global settings.
type SettingsRepository interface {
	Get() (domain.Settings, error)
	Save(settings domain.Settings) error
}

// WorkspaceRepository replaces the whole configuration in one atomic write
// (used by imports: either everything is replaced or nothing is).
type WorkspaceRepository interface {
	ReplaceAll(accounts []domain.Account, webApps []domain.WebApp, settings domain.Settings) error
}

// CatalogProvider exposes the built-in web app templates.
type CatalogProvider interface {
	Apps() []domain.CatalogApp
	FindApp(id string) (domain.CatalogApp, bool)
}

// ThemeProvider exposes the available themes.
type ThemeProvider interface {
	Themes() []domain.Theme
	HasTheme(id string) bool
}

// AvatarStore persists account pictures (already validated PNG bytes).
type AvatarStore interface {
	Save(accountID string, png []byte) error
	// Load returns nil, nil when the account has no picture.
	Load(accountID string) ([]byte, error)
	// Delete succeeds when there is nothing to delete.
	Delete(accountID string) error
}

// IDGenerator creates unique identifiers.
type IDGenerator interface {
	NewID() string
}

// Clock abstracts time for deterministic tests.
type Clock interface {
	Now() time.Time
}
