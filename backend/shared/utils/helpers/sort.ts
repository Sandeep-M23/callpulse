// String comparator that orders embedded numbers numerically (agent-2 before agent-10)
export const byNatural = new Intl.Collator('en', { numeric: true }).compare;
