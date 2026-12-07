// Package idgen generates random identifiers.
package idgen

import (
	"crypto/rand"
	"fmt"
)

// UUID generates RFC 4122 version 4 identifiers using a CSPRNG.
type UUID struct{}

// NewID returns a new random UUID v4.
func (UUID) NewID() string {
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil {
		panic(fmt.Sprintf("idgen: crypto/rand failure: %v", err))
	}
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:16])
}
