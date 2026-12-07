package domain

import (
	"bytes"
	"image"
	"image/png"
)

// Avatar limits. The UI crops and scales pictures to 256x256 before upload,
// so anything bigger is rejected rather than stored.
const (
	MaxAvatarBytes = 512 << 10 // decoded PNG size
	MaxAvatarSide  = 512
)

// NormalizeAvatar checks that data is a real PNG within the limits and
// re-encodes it. Re-encoding drops metadata and any bytes smuggled after the
// image, so only clean pixels ever reach the disk.
func NormalizeAvatar(data []byte) ([]byte, error) {
	if len(data) == 0 {
		return nil, NewValidationError("image", "must not be empty")
	}
	if len(data) > MaxAvatarBytes {
		return nil, NewValidationError("image", "is too large")
	}
	cfg, err := png.DecodeConfig(bytes.NewReader(data))
	if err != nil {
		return nil, NewValidationError("image", "must be a PNG image")
	}
	if cfg.Width < 1 || cfg.Height < 1 || cfg.Width > MaxAvatarSide || cfg.Height > MaxAvatarSide {
		return nil, NewValidationError("image", "must be at most 512x512 pixels")
	}
	img, err := png.Decode(bytes.NewReader(data))
	if err != nil {
		return nil, NewValidationError("image", "must be a PNG image")
	}
	return encodePNG(img)
}

func encodePNG(img image.Image) ([]byte, error) {
	var buf bytes.Buffer
	enc := png.Encoder{CompressionLevel: png.BestCompression}
	if err := enc.Encode(&buf, img); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}
