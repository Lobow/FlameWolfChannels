package httpapi

import (
	"encoding/base64"
	"strings"
	"time"

	"flamewolf/channels/backend/internal/domain"
	"flamewolf/channels/backend/internal/usecase"
)

// --- requests ---------------------------------------------------------------

type accountRequest struct {
	Name  string `json:"name"`
	Email string `json:"email"`
	Color string `json:"color"`
}

func (r accountRequest) toInput() usecase.AccountInput {
	return usecase.AccountInput{Name: r.Name, Email: r.Email, Color: r.Color}
}

type patchAccountRequest struct {
	Muted                *bool `json:"muted"`
	NotificationsEnabled *bool `json:"notificationsEnabled"`
	Enabled              *bool `json:"enabled"`
}

func (r patchAccountRequest) toPatch() usecase.AccountPatch {
	return usecase.AccountPatch(r)
}

type avatarRequest struct {
	// Image is a data URL: "data:image/png;base64,...".
	Image string `json:"image"`
}

type createWebAppRequest struct {
	CatalogID string `json:"catalogId"`
	Name      string `json:"name"`
	URL       string `json:"url"`
	Color     string `json:"color"`
	Isolated  bool   `json:"isolated"`
}

func (r createWebAppRequest) toInput() usecase.WebAppInput {
	return usecase.WebAppInput(r)
}

type patchWebAppRequest struct {
	Name                 *string `json:"name"`
	URL                  *string `json:"url"`
	Color                *string `json:"color"`
	Muted                *bool   `json:"muted"`
	NotificationsEnabled *bool   `json:"notificationsEnabled"`
	Enabled              *bool   `json:"enabled"`
}

func (r patchWebAppRequest) toPatch() usecase.WebAppPatch {
	return usecase.WebAppPatch(r)
}

type reorderRequest struct {
	IDs []string `json:"ids"`
}

type settingsDTO struct {
	ThemeID           string `json:"themeId"`
	Language          string `json:"language"`
	DoNotDisturb      bool   `json:"doNotDisturb"`
	CompactSidebar    bool   `json:"compactSidebar"`
	StartMinimized    bool   `json:"startMinimized"`
	MinimizeToTray    bool   `json:"minimizeToTray"`
	LazyLoadApps      bool   `json:"lazyLoadApps"`
	WebAppsAppearance string `json:"webAppsAppearance"`
}

// --- responses --------------------------------------------------------------

type accountResponse struct {
	ID                   string `json:"id"`
	Name                 string `json:"name"`
	Email                string `json:"email"`
	Color                string `json:"color"`
	Position             int    `json:"position"`
	Partition            string `json:"partition"`
	Muted                bool   `json:"muted"`
	NotificationsEnabled bool   `json:"notificationsEnabled"`
	Enabled              bool   `json:"enabled"`
	// Avatar is the account picture as a PNG data URL, or "" when unset.
	Avatar    string    `json:"avatar"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

func toAccountResponse(a domain.Account, avatar []byte) accountResponse {
	return accountResponse{
		ID: a.ID, Name: a.Name, Email: a.Email, Color: a.Color, Position: a.Position,
		Partition: a.Partition(), Muted: a.Muted, NotificationsEnabled: a.NotificationsEnabled, Enabled: a.Enabled,
		Avatar: pngDataURL(avatar), CreatedAt: a.CreatedAt, UpdatedAt: a.UpdatedAt,
	}
}

type webAppResponse struct {
	ID                   string    `json:"id"`
	AccountID            string    `json:"accountId"`
	CatalogID            string    `json:"catalogId"`
	Name                 string    `json:"name"`
	URL                  string    `json:"url"`
	Color                string    `json:"color"`
	Isolated             bool      `json:"isolated"`
	Muted                bool      `json:"muted"`
	NotificationsEnabled bool      `json:"notificationsEnabled"`
	Enabled              bool      `json:"enabled"`
	Position             int       `json:"position"`
	Partition            string    `json:"partition"`
	CreatedAt            time.Time `json:"createdAt"`
	UpdatedAt            time.Time `json:"updatedAt"`
}

func toWebAppResponse(w domain.WebApp) webAppResponse {
	return webAppResponse{
		ID: w.ID, AccountID: w.AccountID, CatalogID: w.CatalogID, Name: w.Name, URL: w.URL,
		Color: w.Color, Isolated: w.Isolated, Muted: w.Muted, NotificationsEnabled: w.NotificationsEnabled,
		Enabled: w.Enabled, Position: w.Position, Partition: w.Partition(),
		CreatedAt: w.CreatedAt, UpdatedAt: w.UpdatedAt,
	}
}

type deleteResponse struct {
	PurgedPartitions []string `json:"purgedPartitions"`
}

type catalogAppResponse struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	URL         string `json:"url"`
	Color       string `json:"color"`
	Category    string `json:"category"`
	Description string `json:"description"`
}

type themeResponse struct {
	ID     string            `json:"id"`
	Name   string            `json:"name"`
	Dark   bool              `json:"dark"`
	Colors map[string]string `json:"colors"`
}

// --- backup -----------------------------------------------------------------

// backupFormat and backupVersion identify an exported configuration file.
const (
	backupFormat  = "flame-wolf-channels-backup"
	backupVersion = 1
)

type backupDTO struct {
	Format     string             `json:"format"`
	Version    int                `json:"version"`
	ExportedAt time.Time          `json:"exportedAt"`
	Settings   settingsDTO        `json:"settings"`
	Accounts   []backupAccountDTO `json:"accounts"`
	WebApps    []backupWebAppDTO  `json:"webApps"`
}

type backupAccountDTO struct {
	ID                   string    `json:"id"`
	Name                 string    `json:"name"`
	Email                string    `json:"email"`
	Color                string    `json:"color"`
	Position             int       `json:"position"`
	Muted                bool      `json:"muted"`
	NotificationsEnabled bool      `json:"notificationsEnabled"`
	Enabled              bool      `json:"enabled"`
	CreatedAt            time.Time `json:"createdAt"`
	UpdatedAt            time.Time `json:"updatedAt"`
	// Avatar is a PNG data URL, or "".
	Avatar string `json:"avatar"`
}

type backupWebAppDTO struct {
	ID                   string    `json:"id"`
	AccountID            string    `json:"accountId"`
	CatalogID            string    `json:"catalogId"`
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

func toBackupDTO(b usecase.Backup, exportedAt time.Time) backupDTO {
	out := backupDTO{
		Format: backupFormat, Version: backupVersion, ExportedAt: exportedAt, Settings: settingsDTO(b.Settings),
		Accounts: make([]backupAccountDTO, 0, len(b.Accounts)),
		WebApps:  mapSlice(b.WebApps, func(w domain.WebApp) backupWebAppDTO { return backupWebAppDTO(w) }),
	}
	for _, a := range b.Accounts {
		acc := a.Account
		out.Accounts = append(out.Accounts, backupAccountDTO{
			ID: acc.ID, Name: acc.Name, Email: acc.Email, Color: acc.Color, Position: acc.Position,
			Muted: acc.Muted, NotificationsEnabled: acc.NotificationsEnabled, Enabled: acc.Enabled,
			CreatedAt: acc.CreatedAt, UpdatedAt: acc.UpdatedAt, Avatar: pngDataURL(a.Avatar),
		})
	}
	return out
}

func (d backupDTO) toBackup() (usecase.Backup, error) {
	if d.Format != backupFormat {
		return usecase.Backup{}, domain.NewValidationError("format", "is not a Flame Wolf Channels backup")
	}
	if d.Version < 1 || d.Version > backupVersion {
		return usecase.Backup{}, domain.NewValidationError("version", "is not supported by this version of the app")
	}
	out := usecase.Backup{
		Settings: domain.Settings(d.Settings),
		Accounts: make([]usecase.BackupAccount, 0, len(d.Accounts)),
		WebApps:  mapSlice(d.WebApps, func(w backupWebAppDTO) domain.WebApp { return domain.WebApp(w) }),
	}
	for _, a := range d.Accounts {
		var avatar []byte
		if a.Avatar != "" {
			data, err := decodePNGDataURL(a.Avatar)
			if err != nil {
				return usecase.Backup{}, err
			}
			avatar = data
		}
		out.Accounts = append(out.Accounts, usecase.BackupAccount{
			Account: domain.Account{
				ID: a.ID, Name: a.Name, Email: a.Email, Color: a.Color, Position: a.Position,
				Muted: a.Muted, NotificationsEnabled: a.NotificationsEnabled, Enabled: a.Enabled,
				CreatedAt: a.CreatedAt, UpdatedAt: a.UpdatedAt,
			},
			Avatar: avatar,
		})
	}
	return out, nil
}

const pngDataURLPrefix = "data:image/png;base64,"

func pngDataURL(data []byte) string {
	if len(data) == 0 {
		return ""
	}
	return pngDataURLPrefix + base64.StdEncoding.EncodeToString(data)
}

// decodePNGDataURL extracts the bytes of a "data:image/png;base64," URL.
func decodePNGDataURL(raw string) ([]byte, error) {
	b64, ok := strings.CutPrefix(raw, pngDataURLPrefix)
	if !ok {
		return nil, domain.NewValidationError("image", "must be a PNG data URL")
	}
	if base64.StdEncoding.DecodedLen(len(b64)) > domain.MaxAvatarBytes+3 {
		return nil, domain.NewValidationError("image", "is too large")
	}
	data, err := base64.StdEncoding.DecodeString(b64)
	if err != nil {
		return nil, domain.NewValidationError("image", "is not valid base64")
	}
	return data, nil
}

func mapSlice[T, R any](in []T, fn func(T) R) []R {
	out := make([]R, 0, len(in))
	for _, v := range in {
		out = append(out, fn(v))
	}
	return out
}
