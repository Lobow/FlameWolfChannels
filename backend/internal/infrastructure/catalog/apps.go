// Package catalog provides the built-in, read-only catalogs of web apps and themes.
package catalog

import "flamewolf/channels/backend/internal/domain"

// Static implements usecase.CatalogProvider and usecase.ThemeProvider with
// in-memory data compiled into the binary.
type Static struct {
	apps     []domain.CatalogApp
	byID     map[string]domain.CatalogApp
	themes   []domain.Theme
	themeIDs map[string]bool
}

// NewStatic builds the catalogs.
func NewStatic() *Static {
	s := &Static{
		apps:     builtinApps(),
		themes:   builtinThemes(),
		byID:     map[string]domain.CatalogApp{},
		themeIDs: map[string]bool{},
	}
	for _, a := range s.apps {
		s.byID[a.ID] = a
	}
	for _, t := range s.themes {
		s.themeIDs[t.ID] = true
	}
	return s
}

// Apps returns every catalog app.
func (s *Static) Apps() []domain.CatalogApp { return append([]domain.CatalogApp(nil), s.apps...) }

// FindApp looks up a catalog app by id.
func (s *Static) FindApp(id string) (domain.CatalogApp, bool) {
	a, ok := s.byID[id]
	return a, ok
}

// Themes returns every theme.
func (s *Static) Themes() []domain.Theme { return append([]domain.Theme(nil), s.themes...) }

// HasTheme reports whether a theme id exists.
func (s *Static) HasTheme(id string) bool { return s.themeIDs[id] }

func builtinApps() []domain.CatalogApp {
	// Categories are stable keys and names/descriptions are English
	// fallbacks: the UI translates both by id.
	const (
		google  = "google"
		message = "messaging"
		work    = "work"
		social  = "social"
		dev     = "dev"
		ai      = "ai"
	)
	return []domain.CatalogApp{
		{ID: "gmail", Name: "Gmail", URL: "https://mail.google.com/", Color: "#ea4335", Category: google, Description: "Google e-mail"},
		{ID: "google-calendar", Name: "Google Calendar", URL: "https://calendar.google.com/", Color: "#4285f4", Category: google, Description: "Calendar and events"},
		{ID: "google-drive", Name: "Google Drive", URL: "https://drive.google.com/", Color: "#0f9d58", Category: google, Description: "Cloud files"},
		{ID: "google-docs", Name: "Google Docs", URL: "https://docs.google.com/", Color: "#4285f4", Category: google, Description: "Online documents"},
		{ID: "google-meet", Name: "Google Meet", URL: "https://meet.google.com/", Color: "#00897b", Category: google, Description: "Video calls"},
		{ID: "google-chat", Name: "Google Chat", URL: "https://chat.google.com/", Color: "#00ac47", Category: google, Description: "Google Workspace chat"},
		{ID: "google-keep", Name: "Google Keep", URL: "https://keep.google.com/", Color: "#fbbc04", Category: google, Description: "Quick notes"},
		{ID: "youtube", Name: "YouTube", URL: "https://www.youtube.com/", Color: "#ff0000", Category: google, Description: "Videos"},
		{ID: "whatsapp", Name: "WhatsApp", URL: "https://web.whatsapp.com/", Color: "#25d366", Category: message, Description: "Messaging"},
		{ID: "telegram", Name: "Telegram", URL: "https://web.telegram.org/", Color: "#26a5e4", Category: message, Description: "Messaging"},
		{ID: "messenger", Name: "Messenger", URL: "https://www.messenger.com/", Color: "#0084ff", Category: message, Description: "Messaging"},
		{ID: "discord", Name: "Discord", URL: "https://discord.com/app", Color: "#5865f2", Category: message, Description: "Communities and voice"},
		{ID: "slack", Name: "Slack", URL: "https://app.slack.com/client", Color: "#4a154b", Category: work, Description: "Team communication"},
		{ID: "teams", Name: "Microsoft Teams", URL: "https://teams.microsoft.com/", Color: "#5059c9", Category: work, Description: "Team communication"},
		{ID: "outlook", Name: "Outlook", URL: "https://outlook.live.com/mail/", Color: "#0078d4", Category: work, Description: "Microsoft e-mail"},
		{ID: "notion", Name: "Notion", URL: "https://www.notion.so/", Color: "#191919", Category: work, Description: "Notes and wikis"},
		{ID: "trello", Name: "Trello", URL: "https://trello.com/", Color: "#0079bf", Category: work, Description: "Kanban boards"},
		{ID: "linkedin", Name: "LinkedIn", URL: "https://www.linkedin.com/", Color: "#0a66c2", Category: social, Description: "Professional network"},
		{ID: "instagram", Name: "Instagram", URL: "https://www.instagram.com/", Color: "#e1306c", Category: social, Description: "Photos and messages"},
		{ID: "x", Name: "X", URL: "https://x.com/", Color: "#111111", Category: social, Description: "Social network"},
		{ID: "github", Name: "GitHub", URL: "https://github.com/", Color: "#24292f", Category: dev, Description: "Code repositories"},
		{ID: "gitlab", Name: "GitLab", URL: "https://gitlab.com/", Color: "#fc6d26", Category: dev, Description: "Code repositories"},
		{ID: "claude", Name: "Claude", URL: "https://claude.ai/", Color: "#d97757", Category: ai, Description: "AI assistant"},
		{ID: "chatgpt", Name: "ChatGPT", URL: "https://chatgpt.com/", Color: "#10a37f", Category: ai, Description: "AI assistant"},
	}
}
