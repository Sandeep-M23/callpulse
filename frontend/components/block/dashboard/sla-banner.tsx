import { TriangleAlert } from 'lucide-react';
import { formatPercent } from '@/utils/helpers/format';

interface SlaBannerProps {
  slaPercent: number;
  target: number;
}

export const SlaBanner = ({ slaPercent, target }: SlaBannerProps) => (
  <div
    role='alert'
    className='bg-card ring-status-critical/40 flex items-center gap-3 rounded-2xl px-5 py-4 text-sm ring-1 sm:px-[30px]'
  >
    <span className='bg-status-critical/20 text-status-critical grid size-8 shrink-0 place-items-center rounded-full'>
      <TriangleAlert className='size-4' aria-hidden />
    </span>
    <p>
      <span className='font-medium'>Service level below target.</span>{' '}
      <span className='text-subtle-foreground'>
        {formatPercent(slaPercent)} of resolved calls were answered within 20
        seconds; the target is {target}%.
      </span>
    </p>
  </div>
);
