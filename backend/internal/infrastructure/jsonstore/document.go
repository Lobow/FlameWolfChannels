package jsonstore

import (
	"encoding/json"
	"fmt"
	"time"

	"flamewolf/channels/backend/internal/domain"
)

// document is the on-disk schema. Records are decoupled from domain entities
// so the file format can evolve independently from the business rules.
type document struct {
	SchemaVersion int             `json:"schemaVersion"`
	Accounts      []accountRecord `json:"accounts"`
	WebApps       []webAppRecord  `json:"webApps"`
	Settings      settingsRecord  `json:"settings"`
}

type accountRecord struct {
	ID                   string    `json:"id"`
	Name                 string    `json:"name"`
	Email                string    `json:"email,omitempty"`
	Color                string    `json:"color"`
	Position             int       `json:"position"`
	Muted                bool      `json:"muted"`
	NotificationsEnabled bool      `json:"notificationsEnabled"`
	Enabled              bool      `json:"enabled"`
	CreatedAt            time.Time `json:"createdAt"`
	UpdatedAt            time.Time `json:"updatedAt"`
}

type webAppRecord struct {
	ID                   string    `json:"id"`
	AccountID            string    `json:"accountId"`
	CatalogID            string    `json:"catalogId,omitempty"`
	Name                 string    `json:"name"`
	URL                  string    `json:"url"`
	Color                string    `json:"color"`
	Isolated             bool      `json:"isolated"`
	Muted                bool      `json:"muted"`
	NotificationsEnabled bool      `json:"notificationsEnabled"`
	Enabled              bool      `json:"enabled"`
	Position             int       `json:"position"`
	CreatedAt            time.Time `json:"createdAt"`
	UpdatedAt            time.Time `json:"updatedAt"`
}

type settingsRecord struct {
	ThemeID           string `json:"themeId"`
	Language          string `json:"language"`
	DoNotDisturb      bool   `json:"doNotDisturb"`
	CompactSidebar    bool   `json:"compactSidebar"`
	StartMinimized    bool   `json:"startMinimized"`
	MinimizeToTray    bool   `json:"minimizeToTray"`
	LazyLoadApps      bool   `json:"lazyLoadApps"`
	WebAppsAppearance string `json:"webAppsAppearance"`
}

func newDocument() document {
	return document{
		SchemaVersion: schemaVersion,
		Accounts:      []accountRecord{},
		WebApps:       []webAppRecord{},
		Settings:      settingsToRecord(domain.DefaultSettings()),
	}
}

// migrate upgrades older documents in place.
func (d *document) migrate() {
	if d.Accounts == nil {
		d.Accounts = []accountRecord{}
	}
	if d.WebApps == nil {
		d.WebApps = []webAppRecord{}
	}
	if d.Settings.ThemeID == "" {
		d.Settings = settingsToRecord(domain.DefaultSettings())
	}
	if d.Settings.Language == "" {
		d.Settings.Language = domain.LanguageSystem
	}
	if d.Settings.WebAppsAppearance == "" {
		d.Settings.WebAppsAppearance = domain.AppearanceLight
	}
	if d.SchemaVersion < 2 {
		// v2 added per-account switches; existing accounts stay active and audible.
		for i := range d.Accounts {
			d.Accounts[i].Enabled = true
			d.Accounts[i].NotificationsEnabled = true
		}
	}
	d.SchemaVersion = schemaVersion
}

func (d document) clone() (document, error) {
	raw, err := json.Marshal(d)
	if err != nil {
		return document{}, fmt.Errorf("jsonstore: clone: %w", err)
	}
	var out document
	if err := json.Unmarshal(raw, &out); err != nil {
		return document{}, fmt.Errorf("jsonstore: clone: %w", err)
	}
	return out, nil
}

// --- mappers ---------------------------------------------------------------

func accountToRecord(a domain.Account) accountRecord {
	return accountRecord(a)
}

func accountFromRecord(r accountRecord) domain.Account {
	return domain.Account(r)
}

func webAppToRecord(w domain.WebApp) webAppRecord {
	return webAppRecord(w)
}

func webAppFromRecord(r webAppRecord) domain.WebApp {
	return domain.WebApp(r)
}

func settingsToRecord(s domain.Settings) settingsRecord {
	return settingsRecord(s)
}

func settingsFromRecord(r settingsRecord) domain.Settings {
	return domain.Settings(r)
}
