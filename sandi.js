// Hash kata sandi memakai scrypt bawaan Node.js
import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const s = promisify(scrypt);
export async function buatHash(sandi) {
  const garam = randomBytes(16);
  return garam.toString('hex') + ':' + (await s(sandi, garam, 64)).toString('hex');
}
export async function cocok(sandi, hash) {
  const [garam, isi] = hash.split(':');
  return timingSafeEqual(await s(sandi, Buffer.from(garam, 'hex'), 64), Buffer.from(isi, 'hex'));
}
