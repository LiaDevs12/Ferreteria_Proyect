import test from 'node:test'; import assert from 'node:assert'
import { priceCart, clampQty } from './pricing.js'
const P = (id, price, stock) => ({ id, name: id, price, stock })
test('clamp', () => { assert.equal(clampQty(9, 3), 3); assert.equal(clampQty(-1, 3), 0); assert.equal(clampQty(NaN, 3), 0) })
test('totales y envío', () => { const t = priceCart([{ productId: 'a', quantity: 2 }], [P('a', 100, 5)]); assert.deepEqual([t.subtotal, t.shipping, t.total], [200, 129, 329]) })
test('envío gratis y sin stock', () => { assert.equal(priceCart([{ productId: 'a', quantity: 1 }], [P('a', 1000, 1)]).shipping, 0); assert.equal(priceCart([{ productId: 'a', quantity: 1 }], [P('a', 5, 0)]).items.length, 0) })
test('ids numéricos y de texto coinciden', () => { assert.equal(priceCart([{ productId: '7', quantity: 1 }], [P(7, 50, 2)]).items.length, 1) })

/* ==========================================
   FERROMAX - ACTIVIDAD 4.1
   PRUEBAS ADICIONALES DE CAJA BLANCA
========================================== */

test('CB-05: producto inexistente', () => {
    const result = priceCart(
        [{ productId: 'inexistente', quantity: 1 }],
        [P('a', 100, 5)]
    );

    assert.equal(result.items.length, 0);
    assert.equal(result.total, 0);
});

test('CB-06: carrito vacio', () => {
    const result = priceCart([], [P('a', 100, 5)]);

    assert.equal(result.subtotal, 0);
    assert.equal(result.shipping, 0);
    assert.equal(result.total, 0);
});

test('CB-07: carrito con valor null', () => {
    const result = priceCart(null, []);

    assert.equal(result.items.length, 0);
    assert.equal(result.total, 0);
});

test('CB-08: recoleccion en sucursal', () => {
    const result = priceCart(
        [{ productId: 'a', quantity: 1 }],
        [P('a', 100, 5)],
        { delivery: 'sucursal' }
    );

    assert.equal(result.shipping, 0);
    assert.equal(result.total, 100);
});

test('CB-09: envio con subtotal de 998 pesos', () => {
    const result = priceCart(
        [{ productId: 'a', quantity: 1 }],
        [P('a', 998, 5)]
    );

    assert.equal(result.shipping, 129);
    assert.equal(result.total, 1127);
});

test('CB-10: envio gratis desde 999 pesos', () => {
    const result = priceCart(
        [{ productId: 'a', quantity: 1 }],
        [P('a', 999, 5)]
    );

    assert.equal(result.shipping, 0);
    assert.equal(result.total, 999);
});

test('CB-11: cantidad superior al stock', () => {
    const result = priceCart(
        [{ productId: 'a', quantity: 10 }],
        [P('a', 100, 3)]
    );

    assert.equal(result.items[0].quantity, 3);
    assert.equal(result.subtotal, 300);
});

test('CB-12: cantidad decimal', () => {
    assert.equal(clampQty(2.8, 10), 2);
});

test('CB-13: cantidad infinita', () => {
    assert.equal(clampQty(Infinity, 10), 0);
});

test('CB-14: cantidad con texto invalido', () => {
    const result = priceCart(
        [{ productId: 'a', quantity: 'abc' }],
        [P('a', 100, 5)]
    );

    assert.equal(result.items.length, 0);
    assert.equal(result.total, 0);
});
