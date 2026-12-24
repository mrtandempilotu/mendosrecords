import nodemailer from 'nodemailer';
import { waitUntil } from '@vercel/functions';
import { cevap } from '../lib/imza.js';
import { adresDuzelt, cerez, cerezSil, kodDogru, kodUret, listede } from '../lib/oturum.js';

export const maxDuration = 30;

const sayac = new Map();
function cokMu(ip) {
  const t = Date.now();
  if (sayac.size > 5000) sayac.clear();
  const l = (sayac.get(ip) || []).filter((x) => t - x < 60_000);
  l.push(t); sayac.set(ip, l);
  return l.length > 10;
}

async function kodGonder(eposta) {
  if (!await listede(eposta)) return;
  const kod = await kodUret(eposta);
  if (!kod) return;
  const { MAIL_ADRES: user, MAIL_SIFRE: pass } = process.env;
  await nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass: pass.replace(/\s/g, '') }, connectionTimeout: 10_000, socketTimeout: 15_000 }).sendMail({
    from: { name: 'Mendos Records', address: user }, to: eposta,
    subject: `Mendos Records giriş kodun: ${kod}`,
    text: `Giriş kodun: ${kod}\n\nKod 10 dakika geçerli. Bunu sen istemediysen bir şey yapman gerekmiyor.`,
  });
}

export async function POST(request) {
  if (request.headers.get('sec-fetch-site') !== 'same-origin') return cevap({ hata: 'yetki yok' }, 403);
  if (cokMu(request.headers.get('x-real-ip') || '')) return cevap({ hata: 'çok deneme' }, 429);
  let eposta, kod;
  try {
    const ham = await request.text();
    if (ham.length > 1000) throw new Error();
    const g = JSON.parse(ham);
    eposta = adresDuzelt(g.eposta); kod = g.kod === undefined ? null : String(g.kod).replace(/\s/g, '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta) || (kod !== null && !/^\d{6}$/.test(kod))) throw new Error();
  } catch {
    return cevap({ hata: 'eksik veya yanlış yazıldı' }, 400);
  }
  try {
    if (kod === null) {
      if (!process.env.MAIL_ADRES || !process.env.MAIL_SIFRE) return cevap({ hata: 'mail bağlı değil' }, 503);
      // Cevap, adres listede olsa da olmasa da aynı ve aynı hızda döner. Böylece kimin girebildiği anlaşılmaz.
      waitUntil(kodGonder(eposta).catch((e) => console.error('kod gönderilemedi:', e.message)));
      return cevap({ tamam: true });
    }
    if (!await listede(eposta) || !await kodDogru(eposta, kod)) return cevap({ hata: 'kod yanlış' }, 401);
    return cevap({ tamam: true }, 200, { 'Set-Cookie': await cerez(eposta) });
  } catch (e) {
    console.error('giriş:', e.message);
    return cevap({ hata: 'şu an olmuyor' }, 502);
  }
}

export async function DELETE(request) {
  if (request.headers.get('sec-fetch-site') !== 'same-origin') return cevap({ hata: 'yetki yok' }, 403);
  return cevap({ tamam: true }, 200, { 'Set-Cookie': cerezSil });
}
