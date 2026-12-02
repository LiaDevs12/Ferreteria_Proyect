const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function main() {
    // Este generador NO se ejecuta sobre XAMPP ni Railway.
    if (process.env.GITHUB_ACTIONS !== 'true' ||
        process.env.QA_FIXTURE_MODE !== 'ci' ||
        process.env.DB_HOST !== '127.0.0.1' ||
        process.env.DB_NAME !== 'ferromax_qa' ||
        process.env.DB_USER !== 'ferromax_ci') {
        throw new Error('El seed solo se permite en la base temporal de GitHub Actions.');
    }
    if (!process.env.GITHUB_ENV) {
    throw new Error('Falta GITHUB_ENV.');
}
    const postmanDir = path.resolve(__dirname, '../postman');
    const output = path.join(postmanDir, 'ferromax-local.postman_environment.json');
    if (fs.existsSync(output)) throw new Error('El entorno privado ya existe; no se sobrescribira.');
    const environment = JSON.parse(fs.readFileSync(
        path.join(postmanDir, 'ferromax-local.example.postman_environment.json'), 'utf8'));
    const adminPassword = crypto.randomBytes(24).toString('hex');
    const inventoryPassword = crypto.randomBytes(24).toString('hex');
    const clientPassword = crypto.randomBytes(24).toString('hex');
    const values = {
        base_url: 'http://localhost:3000',
        empleado_email: 'admin@example.test',
        empleado_password: adminPassword,
        inventario_email: 'inventario@example.test',
        inventario_password: inventoryPassword
    };
    for (const [key, value] of Object.entries(values)) {
        const entry = environment.values.find(v => v.key === key);
        if (!entry) throw new Error('Falta variable de ejemplo: ' + key);
        entry.value = value;
        entry.enabled = true;
    }
    // Registrar mascaras en el log de Actions sin imprimir credenciales como resultados.
    console.log('::add-mask::' + adminPassword);
    console.log('::add-mask::' + inventoryPassword);
    console.log('::add-mask::' + clientPassword);
    const adminHash = await bcrypt.hash(adminPassword, 10);
    const inventoryHash = await bcrypt.hash(inventoryPassword, 10);
    const clientHash = await bcrypt.hash(clientPassword, 10);
    const conn = await mysql.createConnection({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        charset: 'utf8mb4',
        multipleStatements: true
    });
    try {
        const [[db]] = await conn.query('SELECT DATABASE() AS nombre');
        if (db.nombre !== 'ferromax_qa') throw new Error('Base incorrecta.');
        await conn.beginTransaction();
        const [[state]] = await conn.query(`SELECT
            (SELECT COUNT(*) FROM usuarios) AS usuarios,
            (SELECT COUNT(*) FROM productos) AS productos,
            (SELECT COUNT(*) FROM incidencias_inventario) AS incidencias,
            (SELECT COUNT(*) FROM movimientos_inventario) AS movimientos`);
        if (Object.values(state).some(v => Number(v) !== 0)) {
            throw new Error('La base de pruebas no esta vacia.');
        }
        await conn.query(
    'SET @qa_admin_hash = ?, @qa_inventory_hash = ?, @qa_client_hash = ?',
    [adminHash, inventoryHash, clientHash]
);
        await conn.query(fs.readFileSync(path.join(__dirname, 'seed-qa.sql'), 'utf8'));
        await conn.commit();
        

fs.appendFileSync(
    process.env.GITHUB_ENV,
    [
        'E2E_CLIENT_EMAIL=cliente@example.test',
        `E2E_CLIENT_PASSWORD=${clientPassword}`,
        'E2E_INVENTORY_EMAIL=inventario@example.test',
        `E2E_INVENTORY_PASSWORD=${inventoryPassword}`
    ].join('\n') + '\n'
);
        fs.writeFileSync(output, JSON.stringify(environment, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
        console.log('Datos QA preparados: 3 usuarios, 1 producto, stock 39, 0 incidencias y 0 movimientos.');
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        await conn.end();
    }
}

main().catch(error => {
    // No imprimir consultas SQL ni objetos de error que incluyan credenciales.
    console.error('Error de preparacion QA:', error.code || 'verificar estructura y entorno');
    process.exitCode = 1;
});
