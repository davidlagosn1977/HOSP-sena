const documents = [
  ['CC', 'Cédula de ciudadanía'], ['TI', 'Tarjeta de identidad'], ['RC', 'Registro civil'],
  ['CE', 'Cédula de extranjería'], ['PA', 'Pasaporte'], ['PPT', 'Permiso por Protección Temporal'],
]

export default function PatientFields({ value, onChange, onDocumentBlur, documentNotice }) {
  function input(name, label, type = 'text', placeholder = label) {
    return <label className="field">{label}<input type={type} name={name} value={value[name] ?? ''}
      onChange={onChange} placeholder={placeholder} onBlur={name === 'documento' ? onDocumentBlur : undefined} /></label>
  }
  return <div className="patient-fields">
    <fieldset className="field-group"><legend>Identificación</legend>
      <label className="field">Tipo de documento<select name="tipoDocumento" value={value.tipoDocumento} onChange={onChange}>
        <option value="">Seleccione tipo de documento</option>
        {value.tipoDocumento && !documents.some(([key]) => key === value.tipoDocumento) &&
          <option value={value.tipoDocumento}>{value.tipoDocumento}</option>}
        {documents.map(([key, label]) => <option key={key} value={key}>{key} - {label}</option>)}
      </select></label>
      {input('documento', 'Número de documento')}
      {documentNotice}
      {input('nombres', 'Nombres')}
      {input('apellidos', 'Apellidos')}
      {input('fechaNacimiento', 'Fecha de nacimiento', 'date')}
    </fieldset>
    <fieldset className="field-group"><legend>Contacto y datos generales</legend>
      <label className="field">Género<select name="genero" value={value.genero} onChange={onChange}>
        <option value="">Seleccione género</option><option value="Masculino">Masculino</option><option value="Femenino">Femenino</option>
      </select></label>
      {input('telefono', 'Teléfono', 'tel')}
      {input('direccion', 'Dirección')}
      {input('email', 'Correo electrónico', 'email', 'nombre@correo.com')}
      <label className="field">Estado<select name="estado" value={value.estado} onChange={onChange}>
        <option value="Activo">Activo</option><option value="Inactivo">Inactivo</option>
      </select></label>
    </fieldset>
  </div>
}
