import { IndicatorBadgeProps } from '@/@types/components/block/dashboard.types';
import { TrendPill } from '@/components/shared/trendPill/trendPill';

// Status or outcome as a toned pill with its icon and label.
export const IndicatorBadge = ({ indicator }: IndicatorBadgeProps) => (
  <TrendPill tone={indicator.tone} icon={indicator.icon}>
    {indicator.label}
  </TrendPill>
);
