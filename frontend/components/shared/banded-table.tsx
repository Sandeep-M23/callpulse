import { cn } from '@/lib/utils';

export interface BandedColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  /** Hide below this breakpoint to keep phones readable. */
  hideBelow?: 'sm' | 'md';
  className?: string;
}

interface BandedTableProps<T> {
  label: string;
  columns: BandedColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
}

const HIDE = { sm: 'hidden sm:table-cell', md: 'hidden md:table-cell' };
const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' };

/** Template table: small uppercase headers, airy rows with hairline dividers. */
export const BandedTable = <T,>({
  label,
  columns,
  rows,
  rowKey,
}: BandedTableProps<T>) => (
  <div className='-mx-1 overflow-x-auto px-1'>
    <table className='w-full border-collapse text-xs' aria-label={label}>
      <thead>
        <tr>
          {columns.map((column) => (
            <th
              key={column.key}
              scope='col'
              className={cn(
                'text-label-foreground h-9 px-3 text-[10px] font-semibold tracking-wide uppercase first:pl-0 last:pr-0',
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
          <tr key={rowKey(row)} className='border-border border-t'>
            {columns.map((column) => (
              <td
                key={column.key}
                className={cn(
                  'h-14 px-3 whitespace-nowrap first:pl-0 last:pr-0',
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
  </div>
);
