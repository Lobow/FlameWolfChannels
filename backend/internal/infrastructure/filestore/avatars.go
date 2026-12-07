// Package filestore keeps binary user files (account pictures) next to the
// JSON database, in <dataDir>/avatars/<accountID>.png, with owner-only
// permissions and atomic writes (temp file + fsync + rename).
package filestore

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
)

const (
	avatarsDir = "avatars"
	dirPerm    = 0o700
	filePerm   = 0o600
)

// Same shape as domain ids; checked again here so a bad id can never escape
// the avatars directory, whatever the caller validated.
var safeID = regexp.MustCompile(`^[a-f0-9-]{8,64}$`)

// AvatarStore implements usecase.AvatarStore on the local file system.
type AvatarStore struct{ dir string }

// NewAvatarStore creates <dataDir>/avatars if needed.
func NewAvatarStore(dataDir string) (*AvatarStore, error) {
	dir := filepath.Join(dataDir, avatarsDir)
	if err := os.MkdirAll(dir, dirPerm); err != nil {
		return nil, fmt.Errorf("filestore: create avatars dir: %w", err)
	}
	return &AvatarStore{dir: dir}, nil
}

// Dir returns the avatars directory.
func (s *AvatarStore) Dir() string { return s.dir }

// Save writes (or replaces) the PNG of an account.
func (s *AvatarStore) Save(accountID string, png []byte) error {
	path, err := s.path(accountID)
	if err != nil {
		return err
	}
	tmp, err := os.CreateTemp(s.dir, ".avatar-*.tmp")
	if err != nil {
		return fmt.Errorf("filestore: temp file: %w", err)
	}
	defer os.Remove(tmp.Name()) // no-op after a successful rename
	if err := tmp.Chmod(filePerm); err != nil {
		tmp.Close()
		return fmt.Errorf("filestore: chmod: %w", err)
	}
	if _, err := tmp.Write(png); err != nil {
		tmp.Close()
		return fmt.Errorf("filestore: write: %w", err)
	}
	if err := tmp.Sync(); err != nil {
		tmp.Close()
		return fmt.Errorf("filestore: sync: %w", err)
	}
	if err := tmp.Close(); err != nil {
		return fmt.Errorf("filestore: close: %w", err)
	}
	if err := os.Rename(tmp.Name(), path); err != nil {
		return fmt.Errorf("filestore: rename: %w", err)
	}
	return nil
}

// Load returns the PNG of an account, or nil when it has none.
func (s *AvatarStore) Load(accountID string) ([]byte, error) {
	path, err := s.path(accountID)
	if err != nil {
		return nil, err
	}
	data, err := os.ReadFile(path)
	if errors.Is(err, fs.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("filestore: read: %w", err)
	}
	return data, nil
}

// Delete removes the PNG of an account; a missing file is not an error.
func (s *AvatarStore) Delete(accountID string) error {
	path, err := s.path(accountID)
	if err != nil {
		return err
	}
	if err := os.Remove(path); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return fmt.Errorf("filestore: delete: %w", err)
	}
	return nil
}

func (s *AvatarStore) path(accountID string) (string, error) {
	if !safeID.MatchString(accountID) {
		return "", fmt.Errorf("filestore: invalid account id %q", accountID)
	}
	return filepath.Join(s.dir, accountID+".png"), nil
}
