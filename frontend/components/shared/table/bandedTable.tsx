import { BandedTableProps } from '@/@types/components/shared.types';
import { cn } from 'cn';
import { ROW_ENTER } from '@/utils/constants/motion';

// Classes that hide a column below a breakpoint.
const HIDE = { sm: 'hidden sm:table-cell', md: 'hidden md:table-cell' };

// Text alignment classes for a column.
const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' };

// Compact table with a sticky uppercase header and hairline dividers.
export const BandedTable = <T,>({
  label,
  columns,
  rows,
  rowKey,
}: BandedTableProps<T>) => (
  <table
    className='w-full border-separate border-spacing-0 text-xs'
    aria-label={label}
  >
    <thead>
      <tr>
        {columns.map((column) => (
          <th
            key={column.key}
            scope='col'
            className={cn(
              'text-label-foreground bg-card sticky top-0 z-10 h-9 px-3 text-[10px] font-semibold tracking-wide uppercase shadow-[inset_0_-1px_0_var(--border)] first:pl-0 last:pr-0',
              ALIGN[column.align ?? 'left'],
              column.hideBelow && HIDE[column.hideBelow]
            )}
          >
            {column.header}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((row) => (
        <tr
          key={rowKey(row)}
          className={cn('[&:not(:first-child)>td]:border-t', ROW_ENTER)}
        >
          {columns.map((column) => (
            <td
              key={column.key}
              className={cn(
                'h-11 px-3 whitespace-nowrap first:pl-0 last:pr-0',
                ALIGN[column.align ?? 'left'],
                column.hideBelow && HIDE[column.hideBelow],
                column.className
              )}
            >
              {column.cell(row)}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);
