package usecase

import (
	"flamewolf/channels/backend/internal/domain"
)

// WebAppInput carries the fields used to create a web app. Either CatalogID
// or Name+URL (custom app) must be provided.
type WebAppInput struct {
	CatalogID string
	Name      string
	URL       string
	Color     string
	Isolated  bool
}

// WebAppPatch carries the optional editable fields of a web app.
type WebAppPatch struct {
	Name                 *string
	URL                  *string
	Color                *string
	Muted                *bool
	NotificationsEnabled *bool
	Enabled              *bool
}

// WebAppService implements the web app use cases.
type WebAppService struct {
	accounts AccountRepository
	webApps  WebAppRepository
	catalog  CatalogProvider
	ids      IDGenerator
	clock    Clock
}

// NewWebAppService wires the service with its ports.
func NewWebAppService(accounts AccountRepository, webApps WebAppRepository, catalog CatalogProvider, ids IDGenerator, clock Clock) *WebAppService {
	return &WebAppService{accounts: accounts, webApps: webApps, catalog: catalog, ids: ids, clock: clock}
}

// ListAll returns every web app of every account.
func (s *WebAppService) ListAll() ([]domain.WebApp, error) {
	return s.webApps.List()
}

// ListByAccount returns the web apps of one account ordered by position.
func (s *WebAppService) ListByAccount(accountID string) ([]domain.WebApp, error) {
	if _, err := s.account(accountID); err != nil {
		return nil, err
	}
	return s.webApps.ListByAccount(accountID)
}

// Create adds a web app (from the catalog or custom) to an account.
func (s *WebAppService) Create(accountID string, in WebAppInput) (domain.WebApp, error) {
	if _, err := s.account(accountID); err != nil {
		return domain.WebApp{}, err
	}
	siblings, err := s.webApps.ListByAccount(accountID)
	if err != nil {
		return domain.WebApp{}, err
	}

	app := domain.WebApp{
		AccountID: accountID,
		Name:      in.Name,
		URL:       in.URL,
		Color:     in.Color,
		Isolated:  in.Isolated,
	}
	if in.CatalogID != "" {
		tpl, ok := s.catalog.FindApp(in.CatalogID)
		if !ok {
			return domain.WebApp{}, domain.NewValidationError("catalogId", "unknown catalog app")
		}
		app.CatalogID = tpl.ID
		app.Name = firstNonEmpty(in.Name, tpl.Name)
		app.URL = firstNonEmpty(in.URL, tpl.URL)
		app.Color = firstNonEmpty(in.Color, tpl.Color)
	}
	if app.Color == "" {
		app.Color = "#ff6a1a"
	}

	now := s.clock.Now()
	app.ID = s.ids.NewID()
	app.NotificationsEnabled = true
	app.Enabled = true
	app.Position = len(siblings)
	app.CreatedAt, app.UpdatedAt = now, now
	app.Normalize()
	if err := app.Validate(); err != nil {
		return domain.WebApp{}, err
	}
	if err := s.webApps.Save(app); err != nil {
		return domain.WebApp{}, err
	}
	return app, nil
}

// Update applies a partial update. The session mode (Isolated) is immutable
// because changing it would silently move the user to another login.
func (s *WebAppService) Update(id string, patch WebAppPatch) (domain.WebApp, error) {
	app, err := s.get(id)
	if err != nil {
		return domain.WebApp{}, err
	}
	if patch.Name != nil {
		app.Name = *patch.Name
	}
	if patch.URL != nil {
		app.URL = *patch.URL
	}
	if patch.Color != nil {
		app.Color = *patch.Color
	}
	if patch.Muted != nil {
		app.Muted = *patch.Muted
	}
	if patch.NotificationsEnabled != nil {
		app.NotificationsEnabled = *patch.NotificationsEnabled
	}
	if patch.Enabled != nil {
		app.Enabled = *patch.Enabled
	}
	app.Normalize()
	if err := app.Validate(); err != nil {
		return domain.WebApp{}, err
	}
	app.UpdatedAt = s.clock.Now()
	if err := s.webApps.Save(app); err != nil {
		return domain.WebApp{}, err
	}
	return app, nil
}

// Delete removes a web app, returning its private partition (if any) to purge.
func (s *WebAppService) Delete(id string) (DeleteResult, error) {
	app, err := s.get(id)
	if err != nil {
		return DeleteResult{}, err
	}
	if err := s.webApps.Delete(id); err != nil {
		return DeleteResult{}, err
	}
	result := DeleteResult{PurgedPartitions: []string{}}
	if app.Isolated {
		result.PurgedPartitions = append(result.PurgedPartitions, app.Partition())
	}
	return result, nil
}

// Reorder sets the order of an account's web apps.
func (s *WebAppService) Reorder(accountID string, ids []string) error {
	apps, err := s.ListByAccount(accountID)
	if err != nil {
		return err
	}
	if err := ensurePermutation(apps, ids, func(a domain.WebApp) string { return a.ID }); err != nil {
		return err
	}
	return s.webApps.Reorder(accountID, ids)
}

func (s *WebAppService) account(id string) (domain.Account, error) {
	if err := domain.ValidateID("accountId", id); err != nil {
		return domain.Account{}, err
	}
	return s.accounts.Get(id)
}

func (s *WebAppService) get(id string) (domain.WebApp, error) {
	if err := domain.ValidateID("id", id); err != nil {
		return domain.WebApp{}, err
	}
	return s.webApps.Get(id)
}

func firstNonEmpty(values ...string) string {
	for _, v := range values {
		if v != "" {
			return v
		}
	}
	return ""
}
