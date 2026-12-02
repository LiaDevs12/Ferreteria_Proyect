const path = require('node:path');
const mysql = require('mysql2/promise');

require('dotenv').config({
    path: path.resolve(__dirname, '../../.env')
});

async function resetQA() {
    // Evitar modificaciones en la base original.
    if (process.env.DB_NAME !== 'ferromax_qa' ||
        !['localhost', '127.0.0.1'].includes(process.env.DB_HOST)) {
        throw new Error('La limpieza solo se permite en ferromax_qa local.');
    }

    // La referencia de CI solo se activa en un runner con el usuario temporal.
    const ci = process.env.QA_FIXTURE_MODE === 'ci';
    if (ci && (process.env.GITHUB_ACTIONS !== 'true' ||
        process.env.DB_HOST !== '127.0.0.1' ||
        process.env.DB_USER !== 'ferromax_ci')) {
        throw new Error('El modo CI requiere el entorno temporal de GitHub Actions.');
    }
    if (process.env.GITHUB_ACTIONS === 'true' && !ci) {
        throw new Error('Falta habilitar la referencia CI.');
    }
    const referencia = ci
        ? { incidencias: 0, movimientos: 0, ultimaIncidencia: 0, ultimoMovimiento: 0 }
        : { incidencias: 3, movimientos: 94, ultimaIncidencia: 3, ultimoMovimiento: 103 };
    const stockBase = 39;

    const conn = await mysql.createConnection({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: 'ferromax_qa'
    });

    try {
        const [[db]] = await conn.query('SELECT DATABASE() AS nombre');
        if (db.nombre !== 'ferromax_qa') throw new Error('Base de datos incorrecta.');
        await conn.beginTransaction();

        const [[existencia]] = await conn.query(`
            SELECT existencia_actual AS stock FROM existencias
            WHERE id_producto = 66 FOR UPDATE
        `);

        const [incidencias] = await conn.query(`
            SELECT id_incidencia FROM incidencias_inventario
            WHERE id_incidencia > ? AND id_producto = 66
            AND (descripcion LIKE 'Prueba QA CG-18:%'
                OR descripcion LIKE 'Prueba QA CG-22:%')
        `, [referencia.ultimaIncidencia]);

        for (const incidencia of incidencias) {
            const [[evidencias]] = await conn.query(`
                SELECT COUNT(*) AS total FROM evidencias_incidencia
                WHERE id_incidencia = ?
            `, [incidencia.id_incidencia]);
            if (Number(evidencias.total) !== 0) {
                throw new Error('Se encontraron evidencias inesperadas.');
            }
            await conn.query(`DELETE FROM incidencias_inventario WHERE id_incidencia = ?`,
                [incidencia.id_incidencia]);
        }

        const [movimientos] = await conn.query(`
            DELETE FROM movimientos_inventario
            WHERE id_movimiento > ? AND id_producto = 66 AND id_usuario = 1
            AND tipo_movimiento = 'AJUSTE' AND cantidad = 5
            AND motivo = 'Ajuste de stock desde el panel administrativo'
        `, [referencia.ultimoMovimiento]);

        if (!existencia || Number(existencia.stock) !== stockBase + movimientos.affectedRows * 5) {
            throw new Error('Stock inesperado en la base QA.');
        }
        await conn.query(`
            UPDATE existencias SET existencia_actual = ?,
                fecha_actualizacion = '2026-12-01 00:10:38'
            WHERE id_producto = 66
        `, [stockBase]);

        const [[resultado]] = await conn.query(`
            SELECT (SELECT COUNT(*) FROM incidencias_inventario) AS incidencias,
                   (SELECT COUNT(*) FROM movimientos_inventario) AS movimientos,
                   (SELECT existencia_actual FROM existencias WHERE id_producto = 66) AS stock
        `);
        if (Number(resultado.incidencias) !== referencia.incidencias ||
            Number(resultado.movimientos) !== referencia.movimientos ||
            Number(resultado.stock) !== stockBase) {
            throw new Error('Los datos no coinciden con el estado de referencia.');
        }
        await conn.commit();
        console.log('\n================================');
        console.log('FERROMAX - RESTABLECIMIENTO QA (' + (ci ? 'CI' : 'LOCAL') + ')');
        console.log('================================');
        console.log('Incidencias eliminadas:', incidencias.length);
        console.log('Movimientos eliminados:', movimientos.affectedRows);
        console.table([resultado]);
        console.log('Base de datos QA restablecida correctamente.');
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        await conn.end();
    }
}

module.exports = resetQA;

if (require.main === module) {
    resetQA().catch(error => {
        console.error(error.message);
        process.exitCode = 1;
    });
}
