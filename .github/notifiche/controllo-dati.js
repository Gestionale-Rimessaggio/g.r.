/* Controllo dei dati salvati (SOLO LETTURA): conta quanti documenti hanno una forma che le nuove regole non accetterebbero.
   Stampa solo numeri: il registro di GitHub è pubblico, quindi niente nomi, identificativi o testi.
   Non scrive nulla nel database. */
'use strict';

function stringaOltre(v, max) { return typeof v !== 'string' || v.length > max; }

async function main(admin) {
  var db = admin.firestore(), tot = { aziende: 0, documenti: 0 }, nonOk = {};
  function conta(chiave) { nonOk[chiave] = (nonOk[chiave] || 0) + 1; }

  var az = await db.collection('aziende').select('creato').get();
  tot.aziende = az.size;
  az.forEach(function (d) { if ('creato' in d.data() && stringaOltre(d.data().creato, 40)) conta('aziende: creato non testo o troppo lungo'); });

  var ut = await db.collection('utenti').select('creato', 'modificato', 'tipo', 'codice').get();
  tot.utenti = ut.size;
  ut.forEach(function (d) {
    var x = d.data();
    ['creato', 'modificato'].forEach(function (k) { if (k in x && stringaOltre(x[k], 40)) conta('utenti: ' + k + ' non testo o troppo lungo'); });
    if ('tipo' in x && stringaOltre(x.tipo, 20)) conta('utenti: tipo non testo o troppo lungo');
    if ('codice' in x && stringaOltre(x.codice, 60)) conta('utenti: codice non testo o troppo lungo');
  });

  var LEGATE = ['pin', 'cronometri', 'notifiche'], NON_CONTROLLATE = ['foto', 'attivita', 'aiUso', 'cestino', 'portale'];
  for (var i = 0; i < az.docs.length; i++) {
    try {
      var cols = await az.docs[i].ref.listCollections();
      for (var j = 0; j < cols.length; j++) {
        var nome = cols[j].id; if (NON_CONTROLLATE.indexOf(nome) >= 0) continue; // le regole nuove non si applicano a queste: niente letture inutili
        var snap = await cols[j].select('utente', 'data', '_del', 'creato', 'foto').get();
        snap.forEach(function (d) {
          var x = d.data(); tot.documenti++;
          if ('_del' in x && typeof x._del !== 'boolean') conta('«_del» non vero/falso');
          if (LEGATE.indexOf(nome) >= 0 && x._del !== true && d.id !== x.utente) conta(nome + ': identificativo diverso dall\u2019utente');
          if (nome === 'conferme' && x._del !== true && d.id !== (x.utente || '') + '_' + (x.data || '')) conta('conferme: identificativo diverso da utente_data');
          if (nome === 'richiesteCliente') {
            if ('creato' in x && stringaOltre(x.creato, 40)) conta('richiesteCliente: creato non testo o troppo lungo');
            if ('nome' in x && stringaOltre(x.nome, 80)) conta('richiesteCliente: nome non testo o troppo lungo');
            if ('data' in x && stringaOltre(x.data, 40)) conta('richiesteCliente: data non testo o troppo lunga');
            if ('foto' in x && (!Array.isArray(x.foto) || x.foto.length > 3 || x.foto.some(function (f) { return stringaOltre(f, 60); }))) conta('richiesteCliente: foto fuori forma');
          }
        });
      }
    } catch (e) { conta('azienda non letta (' + (e && e.code ? e.code : 'errore') + ')'); }
  }
  console.log('Letti: ' + tot.aziende + ' aziende, ' + tot.utenti + ' profili, ' + tot.documenti + ' documenti delle aziende.');
  var chiavi = Object.keys(nonOk).sort();
  if (!chiavi.length) console.log('Nessun dato fuori forma.');
  chiavi.forEach(function (k) { console.log(nonOk[k] + ' × ' + k); });
  return nonOk;
}

module.exports = { main: main };
if (require.main === module) {
  var admin = require('firebase-admin');
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) { console.log('Manca il segreto FIREBASE_SERVICE_ACCOUNT.'); process.exit(1); }
  try { admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) }); } // un segreto scritto male non deve finire nel registro pubblico
  catch (e) { console.error('Il segreto FIREBASE_SERVICE_ACCOUNT non è leggibile.'); process.exit(1); }
  main(admin).catch(function (e) { console.error('Controllo non riuscito:', e && e.code ? e.code : 'errore'); process.exit(1); });
}
