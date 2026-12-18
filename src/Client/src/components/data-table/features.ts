import {
  columnVisibilityFeature,
  createColumnHelper,
  rowSelectionFeature,
  tableFeatures,
  type ColumnDef,
  type RowData,
} from '@tanstack/react-table'

export interface GridColumnMeta {
  /** Label used by the column visibility menu */
  label?: string
  headerClassName?: string
  cellClassName?: string
}

// Server-paginated grids only need selection and column visibility;
// sorting/filtering/pagination row models stay on the API.
export const gridFeatures = tableFeatures({
  rowSelectionFeature,
  columnVisibilityFeature,
  columnMeta: {} as GridColumnMeta,
})

export type GridFeatures = typeof gridFeatures

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type GridColumnDef<TData extends RowData> = ColumnDef<GridFeatures, TData, any>

export const gridColumnHelper = <TData extends RowData>() =>
  createColumnHelper<GridFeatures, TData>()
