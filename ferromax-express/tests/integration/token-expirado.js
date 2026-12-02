
import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const secret = process.env.MOBILE_API_SECRET;

if (!secret) {
    throw new Error('MOBILE_API_SECRET no configurado');
}

const payload = {
    id: 0,
    rol: 'INVENTARIO',
    exp: Date.now() - 60000
};

const body = Buffer
    .from(JSON.stringify(payload))
    .toString('base64url');

const signature = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('base64url');

const token = `${body}.${signature}`;

console.log('Fecha de expiracion:');
console.log(new Date(payload.exp).toISOString());

console.log('Token expirado de prueba:');
console.log(token);
