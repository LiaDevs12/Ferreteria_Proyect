
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const newman = require('newman');
const resetQA = require('./reset-qa.cjs');

require('dotenv').config({
    path: path.resolve(__dirname, '../../.env')
});

// ==========================================
// CARGAR COLECCION Y ENTORNO
// ==========================================

const collection = require(
    './ferromax-caja-gris.newman.postman_collection.json'
);

const environment = JSON.parse(
    fs.readFileSync(
        path.join(
            __dirname,
            'ferromax-local.postman_environment.json'
        ),
        'utf8'
    )
);

const get = key =>
    environment.values.find(v => v.key === key)?.value;

const set = (key, value) => {
    environment.values = environment.values.filter(
        v => v.key !== key
    );

    environment.values.push({
        key,
        value,
        enabled: true
    });
};

// ==========================================
// VALIDACIONES DE SEGURIDAD
// ==========================================

if (
    get('base_url') !== 'http://localhost:3000' ||
    !['localhost', '127.0.0.1'].includes(
        process.env.DB_HOST
    ) ||
    process.env.DB_NAME !== 'ferromax_qa'
) {
    throw new Error(
        'Usa servidor local y una copia de BD llamada ferromax_qa.'
    );
}

for (const key of [
    'empleado_email',
    'empleado_password',
    'inventario_email',
    'inventario_password'
]) {
    if (!get(key)) {
        throw new Error('Falta variable: ' + key);
    }
}

// ==========================================
// GENERAR TOKEN EXPIRADO
// ==========================================

const secret = process.env.MOBILE_API_SECRET;

if (!secret) {
    throw new Error(
        'Falta MOBILE_API_SECRET en .env'
    );
}

const body = Buffer.from(
    JSON.stringify({
        id: 1,
        rol: 'ADMINISTRADOR',
        exp: Date.now() - 3600000
    })
).toString('base64url');

const signature = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('base64url');

set('expired_token', body + '.' + signature);

// ==========================================
// LIMPIAR VARIABLES TEMPORALES
// ==========================================

for (const key of [
    'mobile_token',
    'incidencia_id',
    'incidencia_movil_id',
    'stock_inicial',
    'stock_ajustado',
    'conteo_web',
    'conteo_movil'
]) {
    set(key, '');
}

// ==========================================
// CREAR CARPETA DE REPORTES
// ==========================================

const reportsDir = path.resolve(
    __dirname,
    '../reports'
);

fs.mkdirSync(reportsDir, {
    recursive: true
});

// ==========================================
// EJECUTAR PRUEBAS AUTOMATIZADAS
// ==========================================
const falloControlado =
    process.argv.includes('--fallo-controlado');

if (falloControlado) {

    collection.item.push({
        name: 'QA - Fallo controlado',

        request: {
            method: 'GET',
            url: '{{base_url}}/api/health'
        },

        event: [{
            listen: 'test',

            script: {
                type: 'text/javascript',

                exec: [
                    'pm.test("Fallo intencional para verificar limpieza", function () {',
                    '    pm.expect(false).to.eql(true);',
                    '});'
                ]
            }
        }]
    });

    console.log(
        'MODO QA: Fallo controlado habilitado.'
    );
}

async function ejecutarPruebas() {

    let limpiezaPreviaExitosa = false;

    try {

        console.log('\n--- LIMPIEZA PREVIA ---');

        await resetQA();
        limpiezaPreviaExitosa = true;

        console.log('\n--- EJECUTANDO NEWMAN ---');

        await new Promise((resolve, reject) => {

           newman.run({
    collection,
    environment,

    reporters: ['cli', 'json', 'htmlextra'],

    reporter: {
    json: {
        export: path.join(
            reportsDir,
            falloControlado
                ? 'ferromax-fallo-controlado.json'
                : 'ferromax-resultados.json'
        )
    },

    htmlextra: {
        export: path.join(
            reportsDir,
            falloControlado
                ? 'ferromax-fallo-controlado.html'
                : 'ferromax-resultados.html'
        ),

        title: 'FerroMax - Pruebas de Caja Gris',
        browserTitle: 'FerroMax QA',
        titleSize: 4,
        skipSensitiveData: true
    }
},

    bail: true

            }, (err, summary) => {

                if (err) {
                    return reject(err);
                }

                if (summary.run.failures.length > 0) {
                    return reject(
                        new Error('Existen pruebas fallidas.')
                    );
                }

                resolve(summary);
            });
        });

        console.log('\nPruebas de integracion aprobadas.');

    } catch (error) {

        console.error(error.message);
        process.exitCode = 1;

   } finally {

    if (limpiezaPreviaExitosa) {

        console.log('\n--- LIMPIEZA POSTERIOR ---');

        try {

            await resetQA();

        } catch (error) {

            console.error(
                'Error al restablecer la base QA:',
                error.message
            );

            process.exitCode = 1;
        }
    }
}
}

ejecutarPruebas();
