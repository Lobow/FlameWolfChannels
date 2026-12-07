package httpapi_test

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"image"
	"image/color"
	"image/png"
	"math/rand/v2"
	"net/http"
	"strings"
	"testing"
)

// noisyPNG returns a PNG that compresses badly, so its base64 body is bigger
// than the regular 64 KiB request limit.
func noisyPNG(t *testing.T, side int) []byte {
	t.Helper()
	img := image.NewNRGBA(image.Rect(0, 0, side, side))
	rng := rand.New(rand.NewPCG(1, 2))
	for y := range side {
		for x := range side {
			img.Set(x, y, color.NRGBA{uint8(rng.Uint32()), uint8(rng.Uint32()), uint8(rng.Uint32()), 255})
		}
	}
	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func avatarBody(data []byte) string {
	return `{"image":"data:image/png;base64,` + base64.StdEncoding.EncodeToString(data) + `"}`
}

func TestAccountAvatarLifecycle(t *testing.T) {
	h := newRouter(t)
	rec := do(h, http.MethodPost, "/api/accounts", `{"name":"Pessoal","color":"#ff6a1a"}`, nil)
	var acc struct {
		ID     string `json:"id"`
		Avatar string `json:"avatar"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &acc); err != nil || acc.ID == "" {
		t.Fatalf("create account: %d %s", rec.Code, rec.Body)
	}
	if acc.Avatar != "" {
		t.Fatalf("new account must have no avatar")
	}
	path := "/api/accounts/" + acc.ID + "/avatar"

	body := avatarBody(noisyPNG(t, 160))
	if len(body) <= 64<<10 {
		t.Fatalf("test image too small to exercise the larger limit: %d bytes", len(body))
	}
	rec = do(h, http.MethodPut, path, body, nil)
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), `"avatar":"data:image/png;base64,`) {
		t.Fatalf("set avatar: %d %.200s", rec.Code, rec.Body)
	}
	if !strings.Contains(do(h, http.MethodGet, "/api/accounts", "", nil).Body.String(), `"avatar":"data:image/png;base64,`) {
		t.Fatalf("list must include the avatar")
	}

	for name, bad := range map[string]string{
		"not png":     avatarBody([]byte("GIF89a not really")),
		"jpeg prefix": `{"image":"data:image/jpeg;base64,AAAA"}`,
		"too big":     avatarBody(noisyPNG(t, 600)),
	} {
		if got := do(h, http.MethodPut, path, bad, nil).Code; got != http.StatusUnprocessableEntity && got != http.StatusRequestEntityTooLarge {
			t.Errorf("%s: got %d, want rejection", name, got)
		}
	}

	rec = do(h, http.MethodDelete, path, "", nil)
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), `"avatar":""`) {
		t.Fatalf("remove avatar: %d %s", rec.Code, rec.Body)
	}
	if got := do(h, http.MethodPut, "/api/accounts/../../etc/avatar", avatarBody(noisyPNG(t, 8)), nil).Code; got == http.StatusOK {
		t.Fatalf("path traversal must fail")
	}
}
