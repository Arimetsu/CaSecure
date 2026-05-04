function SkeletonTable({ rows = 5, columns = 4 }) {
  return (
    <div className="table-shell">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="skeleton-row">
          {Array.from({ length: columns }).map((__, columnIndex) => (
            <span
              key={columnIndex}
              className={`skeleton ${columnIndex % 3 === 0 ? 'w-sm' : columnIndex % 3 === 1 ? 'w-md' : 'w-lg'}`}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

export default SkeletonTable
