/**
 * Unified type scale — only these sizes are allowed.
 */
export const typography = {
  title: {
    fontSize: 20,
    fontWeight: '700' as const,
    lineHeight: 26,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  bodyMedium: {
    fontSize: 14,
    fontWeight: '500' as const,
    lineHeight: 20,
  },
  bodySemibold: {
    fontSize: 14,
    fontWeight: '600' as const,
    lineHeight: 20,
  },
  caption: {
    fontSize: 10,
    fontWeight: '400' as const,
    lineHeight: 14,
  },
  captionMedium: {
    fontSize: 10,
    fontWeight: '500' as const,
    lineHeight: 14,
  },
  captionSemibold: {
    fontSize: 10,
    fontWeight: '600' as const,
    lineHeight: 14,
  },
} as const;
