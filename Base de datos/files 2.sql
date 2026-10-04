use hosp_sena;
show tables; 
SELECT VERSION();
show databases;
describe pacientes;
INSERT INTO pacientes (
    tipo_documento,
    documento,
    nombres,
    apellidos,
    fecha_nacimiento,
    genero,
    telefono,
    direccion,
    email,
    estado
) VALUES (
    'CC',
    '9999999999',
    'Paciente',
    'Prueba',
    '2000-01-15',
    'Masculino',
    '3000000000',
    'Dirección de prueba',
    'prueba@hosp.com',
    'Activo'
);
SELECT * FROM pacientes;