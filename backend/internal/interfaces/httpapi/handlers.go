package httpapi

import (
	"log/slog"
	"net/http"
	"time"

	"flamewolf/channels/backend/internal/domain"
	"flamewolf/channels/backend/internal/usecase"
)

// AccountHandler exposes the account use cases over HTTP.
type AccountHandler struct {
	svc *usecase.AccountService
	log *slog.Logger
}

func (h *AccountHandler) list(w http.ResponseWriter, _ *http.Request) {
	accounts, err := h.svc.List()
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	out := make([]accountResponse, 0, len(accounts))
	for _, a := range accounts {
		out = append(out, h.toResponse(a))
	}
	writeJSON(w, http.StatusOK, out)
}

// toResponse attaches the account picture. A picture that cannot be read is
// logged and left out: it must never hide the account itself.
func (h *AccountHandler) toResponse(a domain.Account) accountResponse {
	avatar, err := h.svc.Avatar(a.ID)
	if err != nil {
		h.log.Warn("cannot read account picture", "account", a.ID, "err", err)
	}
	return toAccountResponse(a, avatar)
}

func (h *AccountHandler) setAvatar(w http.ResponseWriter, r *http.Request) {
	var req avatarRequest
	if err := decodeJSON(r, &req); err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	data, err := decodePNGDataURL(req.Image)
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	account, err := h.svc.SetAvatar(r.PathValue("id"), data)
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, h.toResponse(account))
}

func (h *AccountHandler) patch(w http.ResponseWriter, r *http.Request) {
	var req patchAccountRequest
	if err := decodeJSON(r, &req); err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	account, err := h.svc.Patch(r.PathValue("id"), req.toPatch())
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, h.toResponse(account))
}

func (h *AccountHandler) removeAvatar(w http.ResponseWriter, r *http.Request) {
	account, err := h.svc.RemoveAvatar(r.PathValue("id"))
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, h.toResponse(account))
}

func (h *AccountHandler) get(w http.ResponseWriter, r *http.Request) {
	account, err := h.svc.Get(r.PathValue("id"))
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, h.toResponse(account))
}

func (h *AccountHandler) create(w http.ResponseWriter, r *http.Request) {
	var req accountRequest
	if err := decodeJSON(r, &req); err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	account, err := h.svc.Create(req.toInput())
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusCreated, h.toResponse(account))
}

func (h *AccountHandler) update(w http.ResponseWriter, r *http.Request) {
	var req accountRequest
	if err := decodeJSON(r, &req); err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	account, err := h.svc.Update(r.PathValue("id"), req.toInput())
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, h.toResponse(account))
}

func (h *AccountHandler) delete(w http.ResponseWriter, r *http.Request) {
	result, err := h.svc.Delete(r.PathValue("id"))
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, deleteResponse(result))
}

func (h *AccountHandler) reorder(w http.ResponseWriter, r *http.Request) {
	var req reorderRequest
	if err := decodeJSON(r, &req); err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	if err := h.svc.Reorder(req.IDs); err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// WebAppHandler exposes the web app use cases over HTTP.
type WebAppHandler struct {
	svc *usecase.WebAppService
	log *slog.Logger
}

func (h *WebAppHandler) listAll(w http.ResponseWriter, _ *http.Request) {
	apps, err := h.svc.ListAll()
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, mapSlice(apps, toWebAppResponse))
}

func (h *WebAppHandler) listByAccount(w http.ResponseWriter, r *http.Request) {
	apps, err := h.svc.ListByAccount(r.PathValue("id"))
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, mapSlice(apps, toWebAppResponse))
}

func (h *WebAppHandler) create(w http.ResponseWriter, r *http.Request) {
	var req createWebAppRequest
	if err := decodeJSON(r, &req); err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	app, err := h.svc.Create(r.PathValue("id"), req.toInput())
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusCreated, toWebAppResponse(app))
}

func (h *WebAppHandler) update(w http.ResponseWriter, r *http.Request) {
	var req patchWebAppRequest
	if err := decodeJSON(r, &req); err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	app, err := h.svc.Update(r.PathValue("id"), req.toPatch())
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, toWebAppResponse(app))
}

func (h *WebAppHandler) delete(w http.ResponseWriter, r *http.Request) {
	result, err := h.svc.Delete(r.PathValue("id"))
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, deleteResponse(result))
}

func (h *WebAppHandler) reorder(w http.ResponseWriter, r *http.Request) {
	var req reorderRequest
	if err := decodeJSON(r, &req); err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	if err := h.svc.Reorder(r.PathValue("id"), req.IDs); err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// SettingsHandler exposes settings and catalogs over HTTP.
type SettingsHandler struct {
	settings *usecase.SettingsService
	catalog  *usecase.CatalogService
	log      *slog.Logger
}

func (h *SettingsHandler) get(w http.ResponseWriter, _ *http.Request) {
	s, err := h.settings.Get()
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, settingsDTO(s))
}

func (h *SettingsHandler) update(w http.ResponseWriter, r *http.Request) {
	var req settingsDTO
	if err := decodeJSON(r, &req); err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	s, err := h.settings.Update(domain.Settings(req))
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, settingsDTO(s))
}

func (h *SettingsHandler) apps(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, mapSlice(h.catalog.Apps(), func(a domain.CatalogApp) catalogAppResponse {
		return catalogAppResponse(a)
	}))
}

func (h *SettingsHandler) themes(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, mapSlice(h.catalog.Themes(), func(t domain.Theme) themeResponse {
		return themeResponse(t)
	}))
}

// BackupHandler exports and imports the whole configuration.
type BackupHandler struct {
	svc *usecase.BackupService
	now func() time.Time
	log *slog.Logger
}

func (h *BackupHandler) export(w http.ResponseWriter, _ *http.Request) {
	b, err := h.svc.Export()
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, toBackupDTO(b, h.now()))
}

func (h *BackupHandler) importBackup(w http.ResponseWriter, r *http.Request) {
	var req backupDTO
	if err := decodeJSON(r, &req); err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	b, err := req.toBackup()
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	res, err := h.svc.Import(b)
	if err != nil {
		writeDomainError(w, h.log, err)
		return
	}
	writeJSON(w, http.StatusOK, deleteResponse{PurgedPartitions: nonNil(res.PurgedPartitions)})
}

func nonNil(s []string) []string {
	if s == nil {
		return []string{}
	}
	return s
}

func health(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}
