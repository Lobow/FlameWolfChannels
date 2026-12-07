package domain

// CatalogApp is a pre-configured web app template the user can add.
type CatalogApp struct {
	ID          string
	Name        string
	URL         string
	Color       string
	Category    string
	Description string
}

// Theme is a named color palette applied by the UI through CSS variables.
type Theme struct {
	ID     string
	Name   string
	Dark   bool
	Colors map[string]string
}
