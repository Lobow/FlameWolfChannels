package catalog

import "flamewolf/channels/backend/internal/domain"

// palette is a compact way to declare a theme. Keys become CSS variables
// (--fw-<key>) in the UI.
type palette struct {
	bg, rail, sidebar, surface, surfaceAlt, border string
	text, textMuted                                string
	primary, primaryContrast, accent               string
	danger, success, badge                         string
	gradientFrom, gradientTo                       string
}

func (p palette) colors() map[string]string {
	return map[string]string{
		"bg":               p.bg,
		"rail":             p.rail,
		"sidebar":          p.sidebar,
		"surface":          p.surface,
		"surface-alt":      p.surfaceAlt,
		"border":           p.border,
		"text":             p.text,
		"text-muted":       p.textMuted,
		"primary":          p.primary,
		"primary-contrast": p.primaryContrast,
		"accent":           p.accent,
		"danger":           p.danger,
		"success":          p.success,
		"badge":            p.badge,
		"gradient-from":    p.gradientFrom,
		"gradient-to":      p.gradientTo,
	}
}

func theme(id, name string, dark bool, p palette) domain.Theme {
	return domain.Theme{ID: id, Name: name, Dark: dark, Colors: p.colors()}
}

func builtinThemes() []domain.Theme {
	return []domain.Theme{
		// Main theme: neutral zinc greys with an orange accent.
		theme(domain.DefaultThemeID, "Graphite", true, palette{
			bg: "#18181b", rail: "#111113", sidebar: "#1f1f23", surface: "#232327", surfaceAlt: "#2e2e33", border: "#3a3a40",
			text: "#f4f4f5", textMuted: "#a1a1aa",
			primary: "#f97316", primaryContrast: "#18181b", accent: "#facc15",
			danger: "#ef4444", success: "#22c55e", badge: "#ef4444",
			gradientFrom: "#3f3f46", gradientTo: "#f97316",
		}),
		// Derived from logo.png (ember red, flame orange, golden yellow, cocoa brown).
		theme("flame-wolf", "Flame Wolf", true, palette{
			bg: "#1a0b08", rail: "#2a0d0a", sidebar: "#3a120c", surface: "#2b1410", surfaceAlt: "#45201a", border: "#5c2a1e",
			text: "#fff4e0", textMuted: "#e7b48a",
			primary: "#ff6a1a", primaryContrast: "#1a0b08", accent: "#ffc93c",
			danger: "#ff4d4d", success: "#7bd88f", badge: "#ff3b1f",
			gradientFrom: "#c62a12", gradientTo: "#ffb02e",
		}),
		theme("ember-light", "Ember Light", false, palette{
			bg: "#fff8ef", rail: "#b8321a", sidebar: "#fff1df", surface: "#ffffff", surfaceAlt: "#ffe7cc", border: "#f2cfa6",
			text: "#3b1a10", textMuted: "#8a5a3e",
			primary: "#e8541a", primaryContrast: "#ffffff", accent: "#f5a623",
			danger: "#d93025", success: "#1e8e3e", badge: "#e8541a",
			gradientFrom: "#e8541a", gradientTo: "#ffc93c",
		}),
		theme("midnight", "Midnight", true, palette{
			bg: "#0d1117", rail: "#0a0e14", sidebar: "#121826", surface: "#161b22", surfaceAlt: "#1f2733", border: "#2a3342",
			text: "#e6edf3", textMuted: "#8b98a9",
			primary: "#4f8cff", primaryContrast: "#ffffff", accent: "#a371f7",
			danger: "#f85149", success: "#3fb950", badge: "#f85149",
			gradientFrom: "#1f6feb", gradientTo: "#a371f7",
		}),
		theme("aurora", "Aurora", true, palette{
			bg: "#0b1418", rail: "#071014", sidebar: "#0f1f25", surface: "#13262d", surfaceAlt: "#1b343d", border: "#24444f",
			text: "#e0fbfc", textMuted: "#8fbcc4",
			primary: "#2ee6a8", primaryContrast: "#04201a", accent: "#b388ff",
			danger: "#ff6b81", success: "#2ee6a8", badge: "#ff6b81",
			gradientFrom: "#2ee6a8", gradientTo: "#7c4dff",
		}),
		theme("ocean", "Ocean Breeze", false, palette{
			bg: "#f3f9ff", rail: "#0b4f8a", sidebar: "#e6f2ff", surface: "#ffffff", surfaceAlt: "#d9ecff", border: "#b9d8f5",
			text: "#0b2540", textMuted: "#4f6f8f",
			primary: "#0a84ff", primaryContrast: "#ffffff", accent: "#00c2c7",
			danger: "#e5484d", success: "#30a46c", badge: "#e5484d",
			gradientFrom: "#0a84ff", gradientTo: "#00c2c7",
		}),
		theme("forest", "Forest", true, palette{
			bg: "#0f1a12", rail: "#0a130c", sidebar: "#142419", surface: "#182c1e", surfaceAlt: "#21402b", border: "#2c5438",
			text: "#eaf5e4", textMuted: "#9fbf9c",
			primary: "#6fcf5b", primaryContrast: "#0b1a0d", accent: "#e0c35a",
			danger: "#ef6a5a", success: "#6fcf5b", badge: "#ef6a5a",
			gradientFrom: "#2f8f46", gradientTo: "#c8d65a",
		}),
		theme("sakura", "Sakura", false, palette{
			bg: "#fff6f8", rail: "#c2416b", sidebar: "#ffeaf0", surface: "#ffffff", surfaceAlt: "#ffdce6", border: "#f6c3d2",
			text: "#3d1424", textMuted: "#94566b",
			primary: "#e0457b", primaryContrast: "#ffffff", accent: "#9b6bd6",
			danger: "#d6336c", success: "#2f9e44", badge: "#e0457b",
			gradientFrom: "#ff8fab", gradientTo: "#c084fc",
		}),
		theme("synthwave", "Neon Sunset", true, palette{
			bg: "#140b24", rail: "#0e0719", sidebar: "#1c1033", surface: "#22133d", surfaceAlt: "#2f1b52", border: "#43286f",
			text: "#fbeaff", textMuted: "#c29fd8",
			primary: "#ff3cac", primaryContrast: "#140b24", accent: "#2bd2ff",
			danger: "#ff5370", success: "#5ef1b5", badge: "#ff3cac",
			gradientFrom: "#ff3cac", gradientTo: "#2bd2ff",
		}),
		theme("amethyst", "Amethyst", true, palette{
			bg: "#15111f", rail: "#100c18", sidebar: "#1d1730", surface: "#231c38", surfaceAlt: "#2f2649", border: "#3f3360",
			text: "#efe9ff", textMuted: "#a99bd0",
			primary: "#9d7bff", primaryContrast: "#15111f", accent: "#ffb86b",
			danger: "#ff6e6e", success: "#7ee2a8", badge: "#ff6e6e",
			gradientFrom: "#6a4cff", gradientTo: "#d16bff",
		}),
		theme("snow", "Snow", false, palette{
			bg: "#ffffff", rail: "#f1f3f5", sidebar: "#f8f9fa", surface: "#ffffff", surfaceAlt: "#eef1f4", border: "#dde2e7",
			text: "#1f2328", textMuted: "#5f6b76",
			primary: "#ff6a1a", primaryContrast: "#ffffff", accent: "#4285f4",
			danger: "#d93025", success: "#188038", badge: "#d93025",
			gradientFrom: "#ff6a1a", gradientTo: "#ffc93c",
		}),
		theme("high-contrast", "High Contrast", true, palette{
			bg: "#000000", rail: "#000000", sidebar: "#0a0a0a", surface: "#000000", surfaceAlt: "#1a1a1a", border: "#ffffff",
			text: "#ffffff", textMuted: "#ffff00",
			primary: "#ffff00", primaryContrast: "#000000", accent: "#00ffff",
			danger: "#ff4040", success: "#00ff66", badge: "#ff4040",
			gradientFrom: "#ffff00", gradientTo: "#00ffff",
		}),
	}
}
