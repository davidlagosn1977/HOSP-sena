export default function PatientPagination({ total, page, pageSize, onPageChange, onPageSizeChange, plural = 'pacientes' }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const visiblePages = Array.from({ length: pages }, (_, index) => index + 1)
    .filter((number) => number === 1 || number === pages || Math.abs(number - page) <= 1)
  return <div className="patients-pagination">
    <p role="status">Mostrando {total ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, total)} de {total} {plural}</p>
    <label className="filter-field">Mostrar<select aria-label={`${plural[0].toUpperCase() + plural.slice(1)} por página`} value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))}>
      {[5, 10, 20].map((size) => <option key={size} value={size}>{size} por página</option>)}
    </select></label>
    <nav className="pagination-controls" aria-label={`Paginación de ${plural}`}>
      <button className="icon-button" aria-label="Página anterior" disabled={page === 1} onClick={() => onPageChange(page - 1)}>‹</button>
      {visiblePages.map((number, index) => <span className="pagination-item" key={number}>
        {index > 0 && number - visiblePages[index - 1] > 1 && <span className="pagination-gap" aria-hidden="true">…</span>}
        <button className={`icon-button ${page === number ? 'pagination-current' : ''}`} aria-label={`Página ${number}`} aria-current={page === number ? 'page' : undefined} onClick={() => onPageChange(number)}>{number}</button>
      </span>)}
      <button className="icon-button" aria-label="Página siguiente" disabled={page === pages} onClick={() => onPageChange(page + 1)}>›</button>
    </nav>
  </div>
}
