import { TriangleAlert } from 'lucide-react';
import { formatPercent } from '@/utils/helpers/format';

interface SlaBannerProps {
  slaPercent: number;
  target: number;
}

export const SlaBanner = ({ slaPercent, target }: SlaBannerProps) => (
  <div
    role='alert'
    className='border-status-critical/40 bg-status-critical/5 flex items-start gap-3 rounded-xl border px-5 py-3 text-sm'
  >
    <TriangleAlert
      className='text-status-critical mt-0.5 size-4 shrink-0'
      aria-hidden
    />
    <div>
      <span className='font-medium'>Service level below target.</span>{' '}
      <span className='text-muted-foreground'>
        {formatPercent(slaPercent)} of resolved calls were answered within 20
        seconds; the target is {target}%.
      </span>
    </div>
  </div>
);
