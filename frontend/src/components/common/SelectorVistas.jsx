export default function SelectorVistas({ etiqueta, opciones, activa, seleccionar }) {
  return <div className="cita-segmentos citas-vistas" role="group" aria-label={etiqueta}>
    {opciones.map(opcion => <button type="button" key={opcion} aria-pressed={opcion === activa}
      onClick={() => seleccionar(opcion)}>{opcion}</button>)}
  </div>
}
