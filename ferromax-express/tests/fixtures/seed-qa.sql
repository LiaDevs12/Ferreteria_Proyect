-- Datos minimos sinteticos para la base temporal de CI.
-- Ejecutar exclusivamente mediante seed-qa.cjs, en la misma conexion.
-- El script establece las variables de sesion con hashes bcrypt aleatorios.
INSERT INTO categorias (id_categoria, nombre, descripcion, activo)
VALUES (10, 'Material electrico QA', 'Categoria de prueba', 1);

INSERT INTO marcas (id_marca, nombre, descripcion, activo)
VALUES (29, 'Marca QA', 'Marca de prueba', 1);

INSERT INTO categoria_marca (id_categoria, id_marca) VALUES (10, 29);

INSERT INTO usuarios
    (id_usuario, nombre, apellido_paterno, correo, password_hash, rol, activo)
VALUES
    (1, 'Admin', 'QA', 'admin@example.test', @qa_admin_hash, 'ADMINISTRADOR', 1),
    (4, 'Inventario', 'QA', 'inventario@example.test', @qa_inventory_hash, 'INVENTARIO', 1);

INSERT INTO administradores (id_administrador, id_usuario) VALUES (1, 1);

INSERT INTO productos
    (id_producto, sku, nombre, descripcion, id_categoria, id_marca, precio, unidad_venta, activo)
VALUES
    (66, '46252', 'Extensión eléctrica uso rudo 10 m calibre 16 Volteck',
     'Extensión reforzada para exteriores y taller con clavija aterrizada y cubierta termoplástica.',
     10, 29, 319.00, 'PIEZA', 1);

INSERT INTO existencias (id_producto, existencia_actual, existencia_minima, fecha_actualizacion)
VALUES (66, 39, 0, '2026-12-01 00:10:38');
-- Cliente ficticio para Playwright.

INSERT INTO usuarios (
    id_usuario,
    nombre,
    apellido_paterno,
    correo,
    password_hash,
    rol,
    activo
)
VALUES (
    2,
    'Cliente',
    'QA',
    'cliente@example.test',
    @qa_client_hash,
    'CLIENTE',
    1
);

INSERT INTO clientes (
    id_cliente,
    id_usuario
)
VALUES (1, 2);
