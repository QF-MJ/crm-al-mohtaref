import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  useTable,
  type ColumnVisibilityState,
  type OnChangeFn,
  type RowData,
  type RowSelectionState,
} from '@tanstack/react-table'
import { Columns3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { gridFeatures, type GridColumnDef } from './features'

const SELECT_COLUMN_ID = '__select'

interface DataTableProps<TData extends RowData> {
  columns: GridColumnDef<TData>[]
  data: TData[]
  getRowId: (row: TData) => string
  /** Selection is owned by the page so it can survive pagination */
  rowSelection?: RowSelectionState
  onRowSelectionChange?: OnChangeFn<RowSelectionState>
  getRowLabel?: (row: TData) => string
  /** Persists hidden columns per user/browser */
  storageKey?: string
  /** Rendered beside the column menu, e.g. search and filter triggers */
  toolbar?: ReactNode
  /** Chips row under the toolbar */
  filtersBar?: ReactNode
  /** Replaces the body: loading, error and empty states */
  state?: ReactNode
  footer?: ReactNode
  /** Background refetch indicator */
  isFetching?: boolean
  /** Data shown belongs to the previous query key */
  isStale?: boolean
  minWidth?: number
  className?: string
}

function readVisibility(key?: string): ColumnVisibilityState {
  if (!key) return {}
  try {
    return JSON.parse(localStorage.getItem(`grid:${key}`) ?? '{}') as ColumnVisibilityState
  } catch {
    return {}
  }
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  getRowId,
  rowSelection,
  onRowSelectionChange,
  getRowLabel,
  storageKey,
  toolbar,
  filtersBar,
  state,
  footer,
  isFetching = false,
  isStale = false,
  minWidth = 720,
  className,
}: DataTableProps<TData>) {
  const { t } = useTranslation()
  const selectable = Boolean(onRowSelectionChange)
  const [columnVisibility, setColumnVisibility] = useState(() => readVisibility(storageKey))
  // Kept in a ref so inline callbacks do not rebuild columns and remount cells
  const rowLabelRef = useRef(getRowLabel)
  const rowIdRef = useRef(getRowId)
  useLayoutEffect(() => {
    rowLabelRef.current = getRowLabel
    rowIdRef.current = getRowId
  })

  const allColumns = useMemo<GridColumnDef<TData>[]>(() => {
    if (!selectable) return columns
    const selectColumn: GridColumnDef<TData> = {
      id: SELECT_COLUMN_ID,
      enableHiding: false,
      meta: { headerClassName: 'w-12', cellClassName: 'w-12' },
      header: ({ table }) => (
        <Checkbox
          aria-label={t('table.selectPage')}
          checked={
            table.getIsAllPageRowsSelected()
              ? true
              : table.getIsSomePageRowsSelected()
                ? 'indeterminate'
                : false
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(value === true)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label={t('table.selectRow', {
            name: rowLabelRef.current?.(row.original) ?? row.id,
          })}
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(value === true)}
        />
      ),
    }
    return [selectColumn, ...columns]
  }, [columns, selectable, t])

  const table = useTable(
    {
      features: gridFeatures,
      columns: allColumns,
      data,
      getRowId: (row) => rowIdRef.current(row),
      enableRowSelection: selectable,
      state: {
        columnVisibility,
        ...(rowSelection ? { rowSelection } : {}),
      },
      onRowSelectionChange,
      onColumnVisibilityChange: (updater) => {
        setColumnVisibility((current) => {
          const next = typeof updater === 'function' ? updater(current) : updater
          if (storageKey) localStorage.setItem(`grid:${storageKey}`, JSON.stringify(next))
          return next
        })
      },
    },
    (tableState) => ({
      rowSelection: tableState.rowSelection,
      columnVisibility: tableState.columnVisibility,
    }),
  )

  const hideable = table.getAllLeafColumns().filter((column) => column.getCanHide())

  return (
    <section
      className={cn(
        'relative overflow-hidden rounded-xl border border-border bg-card shadow-card',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 h-0.5 overflow-hidden transition-opacity',
          isFetching ? 'opacity-100' : 'opacity-0',
        )}
      >
        <div className="grid-progress h-full w-1/3 rounded-full bg-primary" />
      </div>

      {(toolbar || hideable.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-3 sm:px-4">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{toolbar}</div>
          {hideable.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Columns3 aria-hidden="true" />
                  <span className="hidden sm:inline">{t('table.columns')}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>{t('table.visibleColumns')}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {hideable.map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={column.getIsVisible()}
                    onSelect={(event) => event.preventDefault()}
                    onCheckedChange={(value) => column.toggleVisibility(value === true)}
                  >
                    {column.columnDef.meta?.label ?? column.id}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}

      {filtersBar}

      {state ?? (
        <div className="overflow-x-auto">
          <table
            className={cn(
              'w-full border-collapse text-start text-sm transition-opacity',
              isStale && 'opacity-60',
            )}
            style={{ minWidth }}
            aria-busy={isFetching || undefined}
          >
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-border bg-muted/60">
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      scope="col"
                      className={cn(
                        'h-10 px-4 text-start align-middle text-[11px] font-semibold uppercase tracking-wide text-muted-foreground',
                        header.column.columnDef.meta?.headerClassName,
                      )}
                    >
                      {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => {
                const selected = row.getIsSelected()
                return (
                  <tr
                    key={row.id}
                    data-state={selected ? 'selected' : undefined}
                    className={cn(
                      'group border-b border-border/70 transition-colors last:border-b-0',
                      selected ? 'bg-accent/70' : 'hover:bg-muted/50',
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className={cn(
                          'px-4 py-3 align-middle',
                          cell.column.columnDef.meta?.cellClassName,
                        )}
                      >
                        <table.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {!state && footer}
    </section>
  )
}
