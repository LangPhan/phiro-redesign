export interface VirtualGridParams {
  totalItems: number;
  containerWidth: number;
  viewportHeight: number;
  scrollTop: number;
  rowHeight: number;
  gap: number;
  overscanRows?: number;
}

export interface VirtualGridWindow {
  columns: number;
  totalRows: number;
  totalHeight: number;
  startRow: number;
  endRow: number;
  startIndex: number;
  endIndex: number;
  offsetY: number;
  renderedCount: number;
}

/**
 * Determine responsive column count from measured container width.
 */
export function getResponsiveColumns(containerWidth: number): number {
  if (containerWidth >= 1024) return 4;
  if (containerWidth >= 700) return 3;
  if (containerWidth >= 420) return 2;
  return 1;
}

/**
 * Compute O(1) virtualized grid slice for arbitrarily large asset collections (e.g. 120,000+ assets).
 */
export function computeVirtualGridWindow(params: VirtualGridParams): VirtualGridWindow {
  const {
    totalItems,
    containerWidth,
    viewportHeight,
    scrollTop,
    rowHeight,
    gap,
    overscanRows = 2,
  } = params;

  const columns = getResponsiveColumns(containerWidth);
  const safeTotal = Math.max(0, totalItems);
  const rowStride = Math.max(1, rowHeight + gap);
  const totalRows = Math.ceil(safeTotal / columns);
  const totalHeight = totalRows > 0 ? totalRows * rowStride - gap : 0;

  if (safeTotal === 0) {
    return {
      columns,
      totalRows: 0,
      totalHeight: 0,
      startRow: 0,
      endRow: 0,
      startIndex: 0,
      endIndex: 0,
      offsetY: 0,
      renderedCount: 0,
    };
  }

  const clampedScroll = Math.max(0, Math.min(scrollTop, Math.max(0, totalHeight - viewportHeight)));
  const firstVisibleRow = Math.floor(clampedScroll / rowStride);
  const visibleRowCount = Math.ceil(Math.max(viewportHeight, rowStride) / rowStride);

  const startRow = Math.max(0, firstVisibleRow - overscanRows);
  const endRow = Math.min(totalRows, firstVisibleRow + visibleRowCount + overscanRows);

  const startIndex = startRow * columns;
  const endIndex = Math.min(safeTotal, endRow * columns);
  const offsetY = startRow * rowStride;

  return {
    columns,
    totalRows,
    totalHeight,
    startRow,
    endRow,
    startIndex,
    endIndex,
    offsetY,
    renderedCount: Math.max(0, endIndex - startIndex),
  };
}
