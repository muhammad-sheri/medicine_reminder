export const colors = {
  primary: '#1f8a70',
  primaryDark: '#15665340',
  taken: '#2e9e5b',
  missed: '#d64545',
  skipped: '#8a8f98',
  pending: '#e0901a',
  bg: '#f4f6f8',
  card: '#ffffff',
  text: '#1c2530',
  muted: '#6b7280',
  border: '#e3e7eb',
  danger: '#d64545',
};

export const statusColor: Record<string, string> = {
  taken: colors.taken,
  missed: colors.missed,
  skipped: colors.skipped,
  pending: colors.pending,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};
