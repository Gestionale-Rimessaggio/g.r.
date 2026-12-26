/* Gestionale Rimessaggio · copia automatica dei dati di TUTTE le aziende
   Gira su GitHub ogni domenica notte (.github/workflows/copia.yml). Per ogni azienda scrive un file .json nello
   stesso formato di Altro › Copia dei dati (l'amministratore dell'azienda lo recupera con «Recupera ciò che
   manca»); in più un file «servizio» con le raccolte comuni (aziende, profili, codici, gestore). Le foto no.
   Il workflow chiude tutto con la password COPIA_PASSWORD (7-Zip): il repository è pubblico, il file in chiaro
   non esce mai. La copia completa è scritta nell'informativa privacy che le aziende accettano. */
'use strict';

var fs = require('fs');
var crypto = require('crypto');
var SENZA = ['foto']; // pesanti e già fuori dalla copia dell'app

function semplice(v) {
  if (v === null || typeof v !== 'object') return v;
  if (typeof v.toDate === 'function') return v.toDate().toISOString();
  if (typeof v.latitude === 'number' && typeof v.longitude === 'number' && Object.keys(v).length <= 2) return { lat: v.latitude, lon: v.longitude };
  if (typeof v.path === 'string' && typeof v.id === 'string' && v.firestore) return v.path;
  if (Buffer.isBuffer(v) || v instanceof Uint8Array) return Buffer.from(v).toString('base64');
  if (Array.isArray(v)) return v.map(semplice);
  var o = {}; Object.keys(v).forEach(function (k) { o[k] = semplice(v[k]); }); return o;
}

// le raccolte di un'azienda, nel formato dell'app
async function azienda(ref) {
  var cols = (await ref.listCollections()).map(function (c) { return c.id; }).filter(function (n) { return SENZA.indexOf(n) < 0; }).sort();
  var coll = {}, conteggi = {}, tot = 0;
  for (var i = 0; i < cols.length; i++) {
    var snap = await ref.collection(cols[i]).get(), m = {}, n = 0;
    snap.forEach(function (d) { if (cols[i] === 'impostazioni' && d.id === 'backup') return; m[d.id] = semplice(d.data()); n++; });
    coll[cols[i]] = m; conteggi[cols[i]] = n; tot += n;
  }
  return { coll: coll, conteggi: conteggi, tot: tot };
}

// raccolte comuni, con le sottoraccolte (es. servizio/avvisi/lista), per percorso
async function comuni(db) {
  var out = {}, tot = 0;
  async function giro(col) {
    var snap = await col.get();
    for (var i = 0; i < snap.docs.length; i++) {
      var d = snap.docs[i]; out[d.ref.path] = semplice(d.data()); tot++;
      var subs = await d.ref.listCollections();
      for (var j = 0; j < subs.length; j++) await giro(subs[j]);
    }
    // documenti «vuoti» che hanno solo sottoraccolte (servizio/avvisi …)
    var refs = await col.listDocuments();
    for (var k = 0; k < refs.length; k++) {
      if (out[refs[k].path] !== undefined) continue;
      var s2 = await refs[k].listCollections();
      for (var q = 0; q < s2.length; q++) await giro(s2[q]);
    }
  }
  var roots = await db.listCollections();
  for (var r = 0; r < roots.length; r++) {
    if (roots[r].id === 'aziende') { var a = await roots[r].get(); a.forEach(function (d) { out[d.ref.path] = semplice(d.data()); tot++; }); continue; }
    if (SENZA.indexOf(roots[r].id) >= 0) continue;
    await giro(roots[r]);
  }
  return { doc: out, tot: tot };
}

// nome da usare nel file per l'identificativo di un'azienda: com'è se è normale, altrimenti ripulito, accorciato e con una sigla
function idFile(id) {
  id = String(id);
  if (/^[A-Za-z0-9_-]{1,60}$/.test(id)) return id;
  return (id.replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 40) || 'id') + '-' + crypto.createHash('sha1').update(id).digest('hex').slice(0, 8);
}

// scrive un oggetto a pezzi (un documento alla volta) invece che in un'unica stringa enorme: un dato fuori misura non ferma la copia
function scriviJson(fd, v, livelli) {
  if (livelli <= 0 || v === null || typeof v !== 'object' || Array.isArray(v)) {
    var t; try { t = JSON.stringify(v); } catch (e) { t = JSON.stringify({ _errore: 'dato troppo grande per la copia' }); }
    fs.writeSync(fd, t === undefined ? 'null' : t); return;
  }
  var ks = Object.keys(v); fs.writeSync(fd, '{');
  ks.forEach(function (k, i) { fs.writeSync(fd, (i ? ',\n' : '\n') + JSON.stringify(k) + ': '); scriviJson(fd, v[k], livelli - 1); });
  fs.writeSync(fd, '}');
}
function scriviFile(percorso, testa, campo, valore, livelli) {
  var fd = fs.openSync(percorso, 'w');
  try {
    var t = JSON.stringify(testa, null, 1); t = t.slice(0, t.lastIndexOf('}')).replace(/\s+$/, '');
    fs.writeSync(fd, t + ',\n ' + JSON.stringify(campo) + ': '); scriviJson(fd, valore, livelli); fs.writeSync(fd, '\n}\n');
  } finally { fs.closeSync(fd); }
}

function pulito(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9-]+/g, '') || 'azienda'; }

async function main() {
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) throw new Error('Manca il segreto FIREBASE_SERVICE_ACCOUNT.');
  var dir = process.argv[2] || '.';
  var admin = require('firebase-admin');
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  var db = admin.firestore(), now = new Date(), giorno = now.toISOString().slice(0, 10), totale = 0;
  // anche le aziende che esistono solo come cartella (senza documento)
  var refs = await db.collection('aziende').listDocuments();
  var guasti = [];
  for (var i = 0; i < refs.length; i++) {
    var ref = refs[i];
    try { // un'azienda con dati strani non ferma la copia delle altre
      var info = await ref.get(), nome = info.exists && typeof info.data().nome === 'string' ? info.data().nome : '';
      var r = await azienda(ref);
      if (!r.tot && !info.exists) continue;
      var testa = { app: 'Gestionale cantiere', tipo: 'Copia dei dati', formato: 1, creata: now.toISOString(), creataDa: 'Copia automatica', azienda: { id: ref.id, nome: nome }, voci: r.tot, conteggi: r.conteggi };
      scriviFile(dir + '/' + pulito(nome).slice(0, 60) + '-' + idFile(ref.id) + '-copia-' + giorno + '.json', testa, 'collezioni', r.coll, 2);
      totale += r.tot;
      console.log('Azienda ' + idFile(ref.id) + ': ' + r.tot + ' voci.');
      // l'app mostra la data dell'ultima copia automatica in Altro › Copia dei dati: se non si riesce a scriverla, la copia vale lo stesso
      try { await ref.collection('impostazioni').doc('backup').set({ auto: { ultima: now.toISOString(), voci: r.tot } }, { merge: true }); }
      catch (e) { process.exitCode = 1; console.log('Data della copia non scritta per ' + idFile(ref.id) + '.'); }
    } catch (e) { guasti.push(idFile(ref.id)); console.log('Azienda ' + idFile(ref.id) + ' non copiata: ' + (e && e.code ? e.code : 'errore')); }
  }
  var c = await comuni(db);
  scriviFile(dir + '/servizio-copia-' + giorno + '.json', { app: 'Gestionale cantiere', tipo: 'Copia del servizio', formato: 1, creata: now.toISOString(), voci: c.tot }, 'documenti', c.doc, 1);
  if (guasti.length) { console.log('Aziende non copiate: ' + guasti.length + '. Le altre sono state copiate.'); process.exitCode = 1; } // il lavoro finisce, ma resta rosso: è l'avviso per chi guarda GitHub
  console.log('Copia pronta: ' + refs.length + ' aziende, ' + totale + ' voci delle aziende, ' + c.tot + ' documenti comuni.');
}

module.exports = { semplice: semplice, pulito: pulito, idFile: idFile, scriviFile: scriviFile };
if (require.main === module) main().catch(function (e) { console.error(e && e.message ? e.message : e); process.exit(1); });
