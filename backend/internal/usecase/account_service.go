package usecase

import (
	"fmt"

	"flamewolf/channels/backend/internal/domain"
)

// AccountInput carries the user-editable fields of an account.
type AccountInput struct {
	Name  string
	Email string
	Color string
}

// AccountPatch carries the account switches; nil fields are left unchanged.
type AccountPatch struct {
	Muted                *bool
	NotificationsEnabled *bool
	Enabled              *bool
}

// DeleteResult lists the session partitions the desktop shell must wipe so no
// cookie or token of a removed identity stays on disk.
type DeleteResult struct {
	PurgedPartitions []string
}

// AccountService implements the account use cases.
type AccountService struct {
	accounts AccountRepository
	webApps  WebAppRepository
	avatars  AvatarStore
	ids      IDGenerator
	clock    Clock
}

// NewAccountService wires the service with its ports.
func NewAccountService(accounts AccountRepository, webApps WebAppRepository, avatars AvatarStore, ids IDGenerator, clock Clock) *AccountService {
	return &AccountService{accounts: accounts, webApps: webApps, avatars: avatars, ids: ids, clock: clock}
}

// List returns every account ordered by position.
func (s *AccountService) List() ([]domain.Account, error) {
	return s.accounts.List()
}

// Get returns one account.
func (s *AccountService) Get(id string) (domain.Account, error) {
	if err := domain.ValidateID("id", id); err != nil {
		return domain.Account{}, err
	}
	return s.accounts.Get(id)
}

// Create registers a new account at the end of the list.
func (s *AccountService) Create(in AccountInput) (domain.Account, error) {
	existing, err := s.accounts.List()
	if err != nil {
		return domain.Account{}, err
	}
	now := s.clock.Now()
	account := domain.Account{
		ID:       s.ids.NewID(),
		Name:     in.Name,
		Email:    in.Email,
		Color:    in.Color,
		Position: len(existing),
		// New accounts start active, audible and allowed to notify.
		NotificationsEnabled: true,
		Enabled:              true,
		CreatedAt:            now,
		UpdatedAt:            now,
	}
	account.Normalize()
	if err := account.Validate(); err != nil {
		return domain.Account{}, err
	}
	if err := s.ensureUniqueEmail(existing, account); err != nil {
		return domain.Account{}, err
	}
	if err := s.accounts.Save(account); err != nil {
		return domain.Account{}, err
	}
	return account, nil
}

// Update edits an existing account.
func (s *AccountService) Update(id string, in AccountInput) (domain.Account, error) {
	account, err := s.Get(id)
	if err != nil {
		return domain.Account{}, err
	}
	account.Name, account.Email, account.Color = in.Name, in.Email, in.Color
	account.Normalize()
	if err := account.Validate(); err != nil {
		return domain.Account{}, err
	}
	existing, err := s.accounts.List()
	if err != nil {
		return domain.Account{}, err
	}
	if err := s.ensureUniqueEmail(existing, account); err != nil {
		return domain.Account{}, err
	}
	account.UpdatedAt = s.clock.Now()
	if err := s.accounts.Save(account); err != nil {
		return domain.Account{}, err
	}
	return account, nil
}

// Patch changes the account switches (sound, notifications, enabled).
func (s *AccountService) Patch(id string, p AccountPatch) (domain.Account, error) {
	account, err := s.Get(id)
	if err != nil {
		return domain.Account{}, err
	}
	if p.Muted != nil {
		account.Muted = *p.Muted
	}
	if p.NotificationsEnabled != nil {
		account.NotificationsEnabled = *p.NotificationsEnabled
	}
	if p.Enabled != nil {
		account.Enabled = *p.Enabled
	}
	return s.touch(account)
}

// Delete removes an account and all its web apps (cascade).
func (s *AccountService) Delete(id string) (DeleteResult, error) {
	account, err := s.Get(id)
	if err != nil {
		return DeleteResult{}, err
	}
	apps, err := s.webApps.ListByAccount(id)
	if err != nil {
		return DeleteResult{}, err
	}
	partitions := []string{account.Partition()}
	for _, app := range apps {
		if app.Isolated {
			partitions = append(partitions, app.Partition())
		}
	}
	// Children first: a crash in between never leaves orphan web apps.
	if err := s.webApps.DeleteByAccount(id); err != nil {
		return DeleteResult{}, err
	}
	if err := s.accounts.Delete(id); err != nil {
		return DeleteResult{}, err
	}
	// The account is gone either way; a leftover file is harmless and is
	// overwritten if the id is ever reused, so don't fail the delete for it.
	_ = s.avatars.Delete(id)
	return DeleteResult{PurgedPartitions: partitions}, nil
}

// Avatar returns the account picture (PNG), or nil when it has none.
func (s *AccountService) Avatar(id string) ([]byte, error) {
	if err := domain.ValidateID("id", id); err != nil {
		return nil, err
	}
	return s.avatars.Load(id)
}

// SetAvatar validates, cleans and stores the account picture.
func (s *AccountService) SetAvatar(id string, data []byte) (domain.Account, error) {
	account, err := s.Get(id)
	if err != nil {
		return domain.Account{}, err
	}
	clean, err := domain.NormalizeAvatar(data)
	if err != nil {
		return domain.Account{}, err
	}
	if err := s.avatars.Save(id, clean); err != nil {
		return domain.Account{}, err
	}
	return s.touch(account)
}

// RemoveAvatar deletes the account picture, if any.
func (s *AccountService) RemoveAvatar(id string) (domain.Account, error) {
	account, err := s.Get(id)
	if err != nil {
		return domain.Account{}, err
	}
	if err := s.avatars.Delete(id); err != nil {
		return domain.Account{}, err
	}
	return s.touch(account)
}

// touch bumps UpdatedAt so clients notice the picture changed.
func (s *AccountService) touch(account domain.Account) (domain.Account, error) {
	account.UpdatedAt = s.clock.Now()
	if err := s.accounts.Save(account); err != nil {
		return domain.Account{}, err
	}
	return account, nil
}

// Reorder sets the account order. ids must be a permutation of the existing ids.
func (s *AccountService) Reorder(ids []string) error {
	existing, err := s.accounts.List()
	if err != nil {
		return err
	}
	if err := ensurePermutation(existing, ids, func(a domain.Account) string { return a.ID }); err != nil {
		return err
	}
	return s.accounts.Reorder(ids)
}

func (s *AccountService) ensureUniqueEmail(existing []domain.Account, candidate domain.Account) error {
	if candidate.Email == "" {
		return nil
	}
	for _, a := range existing {
		if a.ID != candidate.ID && a.Email == candidate.Email {
			return fmt.Errorf("an account with e-mail %q already exists: %w", candidate.Email, domain.ErrConflict)
		}
	}
	return nil
}

func ensurePermutation[T any](items []T, ids []string, key func(T) string) error {
	if len(items) != len(ids) {
		return domain.NewValidationError("ids", "must contain every item exactly once")
	}
	known := make(map[string]bool, len(items))
	for _, it := range items {
		known[key(it)] = true
	}
	seen := make(map[string]bool, len(ids))
	for _, id := range ids {
		if !known[id] || seen[id] {
			return domain.NewValidationError("ids", "must contain every item exactly once")
		}
		seen[id] = true
	}
	return nil
}
