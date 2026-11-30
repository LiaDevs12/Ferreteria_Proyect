
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';

import {
    clean,
    emailOk,
    handle
} from '../../src/storefront/helpers.js';

/* ==========================================
   FERROMAX - ACTIVIDAD 4.1
   PRUEBAS UNITARIAS CON MOCKS
========================================== */

// Simulacion del objeto response de Express
function crearRespuestaMock(headersSent = false) {
    const res = {
        headersSent: headersSent,
        status: mock.fn(),
        json: mock.fn()
    };

    res.status.mock.mockImplementation(() => res);

    return res;
}

// Pruebas de normalizacion de datos

test('CB-15: eliminar espacios de una cadena', () => {
    assert.equal(clean('  FerroMax  '), 'FerroMax');
});

test('CB-16: limpiar valores nulos e indefinidos', () => {
    assert.equal(clean(null), '');
    assert.equal(clean(undefined), '');
});

test('CB-17: convertir numeros a texto', () => {
    assert.equal(clean(123), '123');
});

// Pruebas de validacion de correo

test('CB-18: correo electronico valido', () => {
    assert.equal(emailOk('cliente@example.com'), true);
});

test('CB-19: correo electronico invalido', () => {
    assert.equal(emailOk('correo-invalido'), false);
});

test('CB-20: correo electronico vacio', () => {
    assert.equal(emailOk(''), false);
});

test('CB-21: correo electronico con espacios', () => {
    assert.equal(
        emailOk('  cliente@example.com  '),
        true
    );
});

// Pruebas con mocks

test('CB-22: ejecutar una solicitud exitosa', async () => {
    const req = {};
    const res = crearRespuestaMock();
    const next = mock.fn();

    const controlador = mock.fn(async () => {
        res.status(200).json({ success: true });
    });

    await handle(controlador)(req, res, next);

    assert.equal(controlador.mock.callCount(), 1);
    assert.deepEqual(
        controlador.mock.calls[0].arguments,
        [req, res, next]
    );
    assert.equal(res.status.mock.calls[0].arguments[0], 200);

    assert.deepEqual(
        res.json.mock.calls[0].arguments[0],
        { success: true }
    );
});

test('CB-23: simular un error de MySQL', async (t) => {
    t.mock.method(console, 'error', () => {});

    const req = {};
    const res = crearRespuestaMock();
    const next = mock.fn();

    const controlador = mock.fn(async () => {
        throw new Error('Conexion MySQL interrumpida');
    });

    await handle(controlador)(req, res, next);

    assert.equal(controlador.mock.callCount(), 1);
    assert.equal(res.status.mock.callCount(), 1);
    assert.equal(res.status.mock.calls[0].arguments[0], 500);
    assert.equal(res.json.mock.callCount(), 1);

    assert.match(
        res.json.mock.calls[0].arguments[0].error,
        /Error del servidor/
    );
});

test('CB-24: evitar respuestas duplicadas', async (t) => {
    t.mock.method(console, 'error', () => {});

    const req = {};
    const res = crearRespuestaMock(true);
    const next = mock.fn();

    const controlador = mock.fn(async () => {
        throw new Error('Error despues de responder');
    });

    await handle(controlador)(req, res, next);

    assert.equal(res.status.mock.callCount(), 0);
    assert.equal(res.json.mock.callCount(), 0);
});
