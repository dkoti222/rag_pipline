// Settled palette: warm off-white, white cards with soft shadows,
// deep teal for primary actions and a light teal tint for highlights.
export const colors = {
  primary: "#115E59", // buttons, user messages
  primaryText: "#FFFFFF",
  accent: "#0F766E", // links, icons
  accentSoft: "#E7F2EF", // tinted backgrounds
  accentBorder: "#B7D8D1",
  background: "#F6F6F3",
  card: "#FFFFFF",
  border: "#E7E6E1",
  text: "#1A1C1B",
  muted: "#5C605E",
  faint: "#A1A5A2", // icons and decoration only: too light for text
  disabled: "#C6CBC8",
  danger: "#B42318",
  dangerSoft: "#FEF3F2",
  success: "#027A48",
  successSoft: "#ECFDF3",
};

// Soft, low shadows for cards.
export const shadow = {
  shadowColor: "#0B2A26",
  shadowOpacity: 0.06,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

// Muted colors for each file type's badge.
export const fileTypes: Record<string, { label: string; color: string; background: string }> = {
  pdf: { label: "PDF", color: "#B42318", background: "#FBEFED" },
  docx: { label: "DOC", color: "#3A57A0", background: "#EEF1F8" },
  md: { label: "MD", color: "#027A48", background: "#EAF4EE" },
  txt: { label: "TXT", color: "#5C605E", background: "#EFEFEC" },
};
