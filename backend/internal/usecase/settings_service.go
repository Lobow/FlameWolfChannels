package usecase

import "flamewolf/channels/backend/internal/domain"

// SettingsService implements the settings use cases.
type SettingsService struct {
	repo   SettingsRepository
	themes ThemeProvider
}

// NewSettingsService wires the service with its ports.
func NewSettingsService(repo SettingsRepository, themes ThemeProvider) *SettingsService {
	return &SettingsService{repo: repo, themes: themes}
}

// Get returns the current settings.
func (s *SettingsService) Get() (domain.Settings, error) {
	return s.repo.Get()
}

// Update validates and replaces the settings.
func (s *SettingsService) Update(next domain.Settings) (domain.Settings, error) {
	if err := next.Validate(); err != nil {
		return domain.Settings{}, err
	}
	if !s.themes.HasTheme(next.ThemeID) {
		return domain.Settings{}, domain.NewValidationError("themeId", "unknown theme")
	}
	if err := s.repo.Save(next); err != nil {
		return domain.Settings{}, err
	}
	return next, nil
}

// CatalogService exposes read-only catalogs (apps and themes).
type CatalogService struct {
	apps   CatalogProvider
	themes ThemeProvider
}

// NewCatalogService wires the service with its ports.
func NewCatalogService(apps CatalogProvider, themes ThemeProvider) *CatalogService {
	return &CatalogService{apps: apps, themes: themes}
}

// Apps lists the web app templates.
func (s *CatalogService) Apps() []domain.CatalogApp { return s.apps.Apps() }

// Themes lists the available themes.
func (s *CatalogService) Themes() []domain.Theme { return s.themes.Themes() }
