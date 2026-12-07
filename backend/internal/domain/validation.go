package domain

import (
	"net/url"
	"regexp"
	"strings"
	"unicode/utf8"
)

var (
	hexColorPattern = regexp.MustCompile(`^#[0-9a-fA-F]{6}$`)
	idPattern       = regexp.MustCompile(`^[a-f0-9-]{8,64}$`)
	emailPattern    = regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]+$`)
)

// MaxNameLength is the maximum length (in runes) of user-provided names.
const MaxNameLength = 64

func validateName(field, value string) error {
	v := strings.TrimSpace(value)
	if v == "" {
		return NewValidationError(field, "must not be empty")
	}
	if utf8.RuneCountInString(v) > MaxNameLength {
		return NewValidationError(field, "is too long")
	}
	return nil
}

func validateColor(field, value string) error {
	if !hexColorPattern.MatchString(value) {
		return NewValidationError(field, "must be a hex color like #ff6a00")
	}
	return nil
}

func validateEmail(field, value string) error {
	if value == "" {
		return nil
	}
	if len(value) > 254 || !emailPattern.MatchString(value) {
		return NewValidationError(field, "must be a valid e-mail address")
	}
	return nil
}

// ValidateWebURL only accepts absolute https URLs (http is allowed for
// loopback hosts, useful for self-hosted tools during development).
func ValidateWebURL(field, raw string) error {
	if len(raw) > 2048 {
		return NewValidationError(field, "is too long")
	}
	u, err := url.Parse(raw)
	if err != nil || u.Host == "" {
		return NewValidationError(field, "must be an absolute URL")
	}
	if u.User != nil {
		return NewValidationError(field, "must not contain credentials")
	}
	switch u.Scheme {
	case "https":
		return nil
	case "http":
		host := u.Hostname()
		if host == "localhost" || host == "127.0.0.1" || host == "::1" {
			return nil
		}
	}
	return NewValidationError(field, "must use https")
}

// ValidateID checks the shape of an identifier coming from outside.
func ValidateID(field, id string) error {
	if !idPattern.MatchString(id) {
		return NewValidationError(field, "is not a valid id")
	}
	return nil
}
