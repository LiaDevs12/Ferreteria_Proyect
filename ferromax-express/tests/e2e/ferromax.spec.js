
import { test, expect } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config();

// ==========================================
// CONFIGURACION QA
// ==========================================

if (
    process.env.DB_NAME !== 'ferromax_qa' ||
    !['localhost', '127.0.0.1'].includes(
        process.env.DB_HOST
    )
) {
    throw new Error(
        'Las pruebas E2E requieren ferromax_qa local.'
    );
}

function credencial(nombre) {
    const valor = process.env[nombre];

    if (!valor) {
        throw new Error(
            `Falta configurar ${nombre} en .env`
        );
    }

    return valor;
}

const dinero = cantidad =>
    new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN'
    }).format(cantidad);

// ==========================================
// CN-01 - INICIO DE SESION DEL CLIENTE
// ==========================================

test('CN-01 - Inicio de sesion del cliente', async ({ page }) => {

    const email = credencial('E2E_CLIENT_EMAIL');
    const password = credencial('E2E_CLIENT_PASSWORD');

    await test.step('Abrir la tienda', async () => {

        await page.goto('/');

        await expect(
            page.locator('#acc')
        ).toBeVisible();
    });

    await test.step('Acceder al formulario de inicio de sesion', async () => {

        await page.locator('a[href="#/cuenta"]').first().click();

        await expect(
            page.locator('#lf')
        ).toBeVisible();
    });

    await test.step('Ingresar credenciales del cliente', async () => {

        await page.locator('#fm-login-email').fill(email);

        await page.locator('#fm-login-password').fill(password);

        await page.locator('#lf button[type="submit"]').click();
    });

    await test.step('Verificar acceso al perfil', async () => {

        await expect(
            page.getByRole('heading', {
                name: 'Mi perfil',
                exact: true
            })
        ).toBeVisible();

        await expect(
            page.locator('.fm-cuenta-data')
        ).toContainText(email);

        await expect(
            page.locator('[data-logout]')
        ).toBeVisible();
    });

    await page.screenshot({
        path: test.info().outputPath('CN-01-perfil.png'),
        fullPage: true
    });

    await test.step('Cerrar sesion del cliente', async () => {

        await page.locator('[data-logout]').click();

        await page.goto('/#/cuenta');

        await expect(
            page.locator('#lf')
        ).toBeVisible();
    });
});

// ==========================================
// CN-02 - BUSQUEDA Y CARRITO DE COMPRAS
// ==========================================

test('CN-02 - Buscar producto y agregar al carrito', async ({ page }) => {

    await test.step('Abrir la tienda', async () => {

        await page.goto('/');

        await expect(
            page.locator('#sq')
        ).toBeVisible();
    });

    await test.step('Buscar producto mediante SKU', async () => {

        await page.locator('#sq').fill('46252');

        await page.locator('#sf button').click();

        await expect(
            page.locator('[data-add="66"]')
        ).toBeVisible();
    });

    await test.step('Agregar producto al carrito', async () => {

        await page.locator('[data-add="66"]').click();

        await expect(
            page.locator('#cc')
        ).toHaveText('1');
    });

    await test.step('Abrir y verificar el carrito', async () => {

        await page.locator('a[aria-label="Ver carrito"]').click();

        const producto = page.locator('.fm-cart-product');

        await expect(producto).toHaveCount(1);

        await expect(producto).toContainText('46252');

        await expect(
            producto.locator('.fm-cart-unit-price strong')
        ).toHaveText(dinero(319));

        await expect(
            producto.locator('.fm-cart-quantity-controls strong')
        ).toHaveText('1');
    });

    await test.step('Aumentar la cantidad y verificar subtotal', async () => {

        await page.locator('[data-inc="66"]').click();

        await expect(
            page.locator('.fm-cart-quantity-controls strong')
        ).toHaveText('2');

        await expect(
            page.locator('.fm-cart-line-total strong')
        ).toHaveText(dinero(638));
    });

    await page.screenshot({
        path: test.info().outputPath('CN-02-carrito.png'),
        fullPage: true
    });

    await test.step('Eliminar producto del carrito', async () => {

        await page.locator('[data-rm="66"]').click();

        await expect(
            page.locator('#cc')
        ).toHaveText('0');

        await expect(
            page.locator('.fm-cart-empty')
        ).toBeVisible();
    });
});

// ==========================================
// CN-03 - CONSULTA DE INVENTARIO
// ==========================================

test('CN-03 - Acceso y consulta de inventario', async ({ page }) => {

    const email = credencial('E2E_INVENTORY_EMAIL');
    const password = credencial('E2E_INVENTORY_PASSWORD');

    await test.step('Abrir acceso administrativo', async () => {

        await page.goto('/admin/login.html');

        await expect(
            page.locator('#loginForm')
        ).toBeVisible();
    });

    await test.step('Ingresar como personal de inventario', async () => {

        await page.locator('#email').fill(email);

        await page.locator('#password').fill(password);

        await page.locator('#loginForm button[type="submit"]').click();

        await expect(page).toHaveURL(/dashboard\.html/);
    });

    await test.step('Acceder al modulo de inventario', async () => {

        await page.locator(
            'a[href="inventario.html#productos"]'
        ).first().click();

        await expect(
            page.locator('#ferromaxInventory')
        ).toBeVisible();

        await expect(
            page.locator('#invBuscar')
        ).toBeVisible();
    });

    await test.step('Buscar producto por SKU', async () => {

        await page.locator('#invBuscar').fill('46252');

        const fila = page.locator(
            '#invTablaProductos tr'
        ).filter({
            hasText: '46252'
        });

        await expect(fila).toHaveCount(1);

        await expect(
            fila.locator('td').nth(1)
        ).toHaveText('46252');

        await expect(
            fila.locator('td').nth(3).locator('strong')
        ).toHaveText('39');

        await expect(
            fila.getByRole('button', {
                name: 'Reportar'
            })
        ).toBeVisible();
    });

    await page.screenshot({
        path: test.info().outputPath('CN-03-inventario.png'),
        fullPage: true
    });
});
