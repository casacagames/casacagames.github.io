// Roda todo dia às 7h (Brasília) pelo GitHub Actions.
// Para cada evento com alerta marcado para hoje, manda um push só para quem escolheu aquela categoria
// (cada inscrito tem tags no OneSignal: lua=1, eclipse=1, meteoros=0 ...).
// Variáveis: ONESIGNAL_APP_ID, ONESIGNAL_REST_KEY, SITE_URL, TESTE ("sim" manda um aviso de teste para todos)
const fs = require('fs');
const path = require('path');

const p2 = (n) => String(n).padStart(2, '0');
const agoraBR = new Date(Date.now() - 3 * 3600e3);
const hoje = `${agoraBR.getUTCFullYear()}-${p2(agoraBR.getUTCMonth() + 1)}-${p2(agoraBR.getUTCDate())}`;

async function enviar(titulo, texto, filtros, url) {
  const { ONESIGNAL_APP_ID, ONESIGNAL_REST_KEY } = process.env;
  const corpo = {
    app_id: ONESIGNAL_APP_ID, target_channel: 'push',
    headings: { en: titulo, pt: titulo }, contents: { en: texto, pt: texto },
    url,
  };
  if (filtros) corpo.filters = filtros; else corpo.included_segments = ['Total Subscriptions'];
  const r = await fetch('https://api.onesignal.com/notifications?c=push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Key ${ONESIGNAL_REST_KEY}` },
    body: JSON.stringify(corpo),
  });
  console.log(r.status, titulo, await r.text());
  if (!r.ok) process.exitCode = 1;
}

async function main() {
  if (!process.env.ONESIGNAL_APP_ID || !process.env.ONESIGNAL_REST_KEY) { console.log('OneSignal ainda não configurado (faltam os segredos). Nada a enviar.'); return; }
  const site = process.env.SITE_URL || '';
  if (process.env.TESTE === 'sim') await enviar('✨ Teste do Lunário', 'Os alertas estão funcionando!', null, site);

  const arq = path.join(__dirname, '..', 'dados', `${hoje.slice(0, 4)}.json`);
  if (!fs.existsSync(arq)) { console.log('Sem dados para', hoje.slice(0, 4), '— rode gerar-eventos.js.'); return; }
  const eventos = JSON.parse(fs.readFileSync(arq, 'utf8')).filter((e) => (e.alerta || []).includes(hoje));
  if (!eventos.length) { console.log(`${hoje}: nenhum evento com alerta hoje.`); return; }
  for (const e of eventos) {
    const vespera = e.cat === 'eclipse' && e.alerta.length > 1 && e.alerta[0] === hoje;
    const titulo = vespera ? `Amanhã: ${e.push[0]}` : e.push[0];
    await enviar(titulo, e.push[1], [{ field: 'tag', key: e.cat, relation: '=', value: '1' }], `${site}#${e.id}`);
  }
}
main().catch((e) => { console.error(e.message); process.exit(1); });
