package domain

import (
	"strings"
	"time"
)

// WebApp is a web application (Gmail, WhatsApp, Slack...) added to an account.
//
// By default a web app shares the session of its account, so logging into
// Google once is enough for Gmail, Drive and Calendar of that account.
// When Isolated is true it gets a private session, allowing a different
// login for that single app inside the same account.
type WebApp struct {
	ID                   string
	AccountID            string
	CatalogID            string
	Name                 string
	URL                  string
	Color                string
	Isolated             bool
	Muted                bool
	NotificationsEnabled bool
	Enabled              bool
	Position             int
	CreatedAt            time.Time
	UpdatedAt            time.Time
}

// Partition resolves the session partition the web app must run in.
func (w WebApp) Partition() string {
	if w.Isolated {
		return PartitionPrefix + "app-" + w.ID
	}
	return Account{ID: w.AccountID}.Partition()
}

// Normalize trims user input.
func (w *WebApp) Normalize() {
	w.Name = strings.TrimSpace(w.Name)
	w.URL = strings.TrimSpace(w.URL)
	w.Color = strings.ToLower(strings.TrimSpace(w.Color))
}

// Validate enforces the web app invariants.
func (w WebApp) Validate() error {
	if err := ValidateID("accountId", w.AccountID); err != nil {
		return err
	}
	if err := validateName("name", w.Name); err != nil {
		return err
	}
	if err := ValidateWebURL("url", w.URL); err != nil {
		return err
	}
	return validateColor("color", w.Color)
}
