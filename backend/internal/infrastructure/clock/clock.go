// Package clock provides the system clock.
package clock

import "time"

// System is the real wall clock (UTC).
type System struct{}

// Now returns the current UTC time.
func (System) Now() time.Time { return time.Now().UTC() }
