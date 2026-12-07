// Package jsonstore implements the persistence ports on top of a single local
// JSON file. Writes are serialized, transactional (all-or-nothing in memory)
// and atomic on disk (temp file + fsync + rename), with owner-only permissions.
package jsonstore

import (
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"log/slog"
	"os"
	"path/filepath"
	"sync"
	"time"
)

const (
	schemaVersion = 2
	fileName      = "database.json"
	dirPerm       = 0o700
	filePerm      = 0o600
	maxFileSize   = 16 << 20 // 16 MiB
)

// Store owns the in-memory document and its file.
type Store struct {
	mu   sync.RWMutex
	path string
	doc  document
	log  *slog.Logger
}

// Open loads (or initializes) the database stored in dataDir.
func Open(dataDir string, log *slog.Logger) (*Store, error) {
	if err := os.MkdirAll(dataDir, dirPerm); err != nil {
		return nil, fmt.Errorf("jsonstore: create data dir: %w", err)
	}
	s := &Store{path: filepath.Join(dataDir, fileName), log: log}
	if err := s.load(); err != nil {
		return nil, err
	}
	return s, nil
}

// Path returns the database file location.
func (s *Store) Path() string { return s.path }

func (s *Store) load() error {
	info, err := os.Stat(s.path)
	if errors.Is(err, fs.ErrNotExist) {
		s.doc = newDocument()
		return s.flush(s.doc)
	}
	if err != nil {
		return fmt.Errorf("jsonstore: stat: %w", err)
	}
	if info.Size() > maxFileSize {
		return fmt.Errorf("jsonstore: %s exceeds %d bytes", s.path, maxFileSize)
	}
	raw, err := os.ReadFile(s.path)
	if err != nil {
		return fmt.Errorf("jsonstore: read: %w", err)
	}
	var doc document
	if err := json.Unmarshal(raw, &doc); err != nil {
		// Never destroy user data: keep the broken file aside and start clean.
		quarantine := fmt.Sprintf("%s.corrupt-%d", s.path, time.Now().Unix())
		if renameErr := os.Rename(s.path, quarantine); renameErr != nil {
			return fmt.Errorf("jsonstore: corrupt database and quarantine failed: %w", renameErr)
		}
		s.log.Warn("database file was corrupt; moved aside", "file", quarantine)
		s.doc = newDocument()
		return s.flush(s.doc)
	}
	doc.migrate()
	s.doc = doc
	return nil
}

// read runs fn with a read lock. fn must not keep references to the document.
func (s *Store) read(fn func(d *document)) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	fn(&s.doc)
}

// write runs fn against a copy of the document. Only when fn succeeds and the
// copy is durably written does it become the live document.
func (s *Store) write(fn func(d *document) error) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	draft, err := s.doc.clone()
	if err != nil {
		return err
	}
	if err := fn(&draft); err != nil {
		return err
	}
	if err := s.flush(draft); err != nil {
		return err
	}
	s.doc = draft
	return nil
}

func (s *Store) flush(doc document) error {
	raw, err := json.MarshalIndent(doc, "", "  ")
	if err != nil {
		return fmt.Errorf("jsonstore: encode: %w", err)
	}
	tmp, err := os.CreateTemp(filepath.Dir(s.path), ".database-*.tmp")
	if err != nil {
		return fmt.Errorf("jsonstore: temp file: %w", err)
	}
	tmpName := tmp.Name()
	defer os.Remove(tmpName) // no-op after a successful rename

	if err := tmp.Chmod(filePerm); err != nil && !errors.Is(err, fs.ErrInvalid) {
		s.log.Debug("chmod not supported", "err", err)
	}
	if _, err := tmp.Write(raw); err != nil {
		tmp.Close()
		return fmt.Errorf("jsonstore: write: %w", err)
	}
	if err := tmp.Sync(); err != nil {
		tmp.Close()
		return fmt.Errorf("jsonstore: sync: %w", err)
	}
	if err := tmp.Close(); err != nil {
		return fmt.Errorf("jsonstore: close: %w", err)
	}
	if err := os.Rename(tmpName, s.path); err != nil {
		return fmt.Errorf("jsonstore: replace: %w", err)
	}
	return nil
}
