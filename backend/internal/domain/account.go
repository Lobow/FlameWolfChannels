package domain

import (
	"strings"
	"time"
)

// PartitionPrefix namespaces every Electron session partition owned by the app.
// The desktop shell refuses to attach web views to partitions outside it.
const PartitionPrefix = "persist:fwc-"

// Account is a signed-in identity (e.g. a Google account). Every account owns
// an isolated browser session, so cookies and logins never leak across accounts.
type Account struct {
	ID       string
	Name     string
	Email    string
	Color    string
	Position int
	// Muted silences every web app of the account.
	Muted bool
	// NotificationsEnabled=false blocks notifications of every web app of the account.
	NotificationsEnabled bool
	// Enabled=false keeps the account listed but stops all its web apps.
	Enabled   bool
	CreatedAt time.Time
	UpdatedAt time.Time
}

// Partition returns the persistent session partition shared by the account's web apps.
func (a Account) Partition() string {
	return PartitionPrefix + "acc-" + a.ID
}

// Normalize trims user input.
func (a *Account) Normalize() {
	a.Name = strings.TrimSpace(a.Name)
	a.Email = strings.ToLower(strings.TrimSpace(a.Email))
	a.Color = strings.ToLower(strings.TrimSpace(a.Color))
}

// Validate enforces the account invariants.
func (a Account) Validate() error {
	if err := validateName("name", a.Name); err != nil {
		return err
	}
	if err := validateEmail("email", a.Email); err != nil {
		return err
	}
	return validateColor("color", a.Color)
}
