package domain

// DefaultThemeID is the theme used on first run (and the first one listed).
const DefaultThemeID = "graphite"

// Appearance modes for web app pages (prefers-color-scheme). Independent from the UI theme.
const (
	AppearanceLight  = "light"
	AppearanceDark   = "dark"
	AppearanceSystem = "system"
)

var supportedAppearances = map[string]bool{AppearanceLight: true, AppearanceDark: true, AppearanceSystem: true}

// LanguageSystem makes the UI follow the operating system language.
const LanguageSystem = "system"

// Language choices supported by the UI.
var supportedLanguages = map[string]bool{LanguageSystem: true, "pt-BR": true, "en-US": true}

// Settings are the global user preferences.
type Settings struct {
	ThemeID        string
	Language       string
	DoNotDisturb   bool
	CompactSidebar bool
	StartMinimized bool
	MinimizeToTray bool
	LazyLoadApps   bool
	// WebAppsAppearance controls how web apps render (light/dark/system).
	// The UI theme is never applied inside web apps.
	WebAppsAppearance string
}

// DefaultSettings returns the settings used on first run.
func DefaultSettings() Settings {
	return Settings{
		ThemeID:           DefaultThemeID,
		Language:          LanguageSystem,
		MinimizeToTray:    true,
		LazyLoadApps:      true,
		WebAppsAppearance: AppearanceLight,
	}
}

// Validate enforces settings invariants. Theme existence is checked by the
// use case because the theme catalog is an external port.
func (s Settings) Validate() error {
	if s.ThemeID == "" {
		return NewValidationError("themeId", "must not be empty")
	}
	if !supportedLanguages[s.Language] {
		return NewValidationError("language", "is not supported")
	}
	if !supportedAppearances[s.WebAppsAppearance] {
		return NewValidationError("webAppsAppearance", "must be light, dark or system")
	}
	return nil
}
