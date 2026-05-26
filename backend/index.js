const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// ── Database setup ──────────────────────────────────────────────────────────
const db = new Database(path.join(__dirname, 'finanzas.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS tarjetas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    banco TEXT NOT NULL,
    tipo TEXT NOT NULL,
    beneficio TEXT,
    pct_restaurantes REAL DEFAULT 0,
    pct_super REAL DEFAULT 0,
    pct_gasolina REAL DEFAULT 0,
    pct_plataformas REAL DEFAULT 0,
    pct_resto REAL DEFAULT 0,
    millas_por_q REAL DEFAULT 0,
    fecha_corte INTEGER,
    fecha_pago INTEGER,
    color TEXT DEFAULT '#185FA5',
    activa INTEGER DEFAULT 1,
    cancelar INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS saldos_tc (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tarjeta_id INTEGER NOT NULL,
    mes TEXT NOT NULL,
    saldo_gtq REAL DEFAULT 0,
    saldo_usd REAL DEFAULT 0,
    FOREIGN KEY(tarjeta_id) REFERENCES tarjetas(id),
    UNIQUE(tarjeta_id, mes)
  );

  CREATE TABLE IF NOT EXISTS gastos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fecha TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    categoria TEXT NOT NULL,
    subcategoria TEXT,
    monto REAL NOT NULL,
    moneda TEXT DEFAULT 'GTQ',
    tarjeta_id INTEGER,
    mes TEXT NOT NULL,
    notas TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY(tarjeta_id) REFERENCES tarjetas(id)
  );

  CREATE TABLE IF NOT EXISTS ingresos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mes TEXT NOT NULL,
    monto REAL NOT NULL,
    moneda TEXT DEFAULT 'GTQ',
    descripcion TEXT,
    UNIQUE(mes)
  );

  CREATE TABLE IF NOT EXISTS metas_ahorro (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    meta REAL NOT NULL,
    acumulado REAL DEFAULT 0,
    moneda TEXT DEFAULT 'GTQ',
    activa INTEGER DEFAULT 1
  );
`);

// Seed tarjetas if empty
const count = db.prepare('SELECT COUNT(*) as c FROM tarjetas').get();
if (count.c === 0) {
  const insertTC = db.prepare(`
    INSERT INTO tarjetas (nombre, banco, tipo, beneficio, pct_restaurantes, pct_super, pct_gasolina, pct_plataformas, pct_resto, millas_por_q, fecha_corte, fecha_pago, color, cancelar)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertTC.run('Fichosa Visa Oro Cashback', 'Fichosa', 'VISA', 'cashback', 7, 1, 1, 1, 1, 0, 16, 9, '#1a5276', 0);
  insertTC.run('BAC AMEX Lifemiles Platinum', 'BAC Credomatic', 'AMEX', 'millas', 0, 0, 0, 0, 0, 1.5, 15, 8, '#154360', 0);
  insertTC.run('BAC Visa Cashback Clásica', 'BAC Credomatic', 'VISA', 'cashback', 1, 5, 3, 1, 1, 0, 15, 8, '#196f3d', 0);
  insertTC.run('BAC AMEX Blue', 'BAC Credomatic', 'AMEX', 'cashback', 1, 1, 1, 3, 1, 0, 15, 8, '#555555', 1);
  insertTC.run('Promerica YSI Visa', 'Promerica', 'VISA', 'puntos', 0, 0, 0, 0, 0, 0, 23, 16, '#6c3483', 1);
  insertTC.run('Promerica Mastercard Cashback', 'Promerica', 'MASTERCARD', 'cashback', 1, 1, 1, 1, 1, 0, 23, 16, '#7d3c98', 0);
  insertTC.run('G&T Mastercard Oro', 'G&T Continental', 'MASTERCARD', 'puntos', 0, 0, 0, 0, 0, 0, 9, 4, '#784212', 0);

  // Saldos abril 2026
  const insertSaldo = db.prepare('INSERT OR REPLACE INTO saldos_tc (tarjeta_id, mes, saldo_gtq, saldo_usd) VALUES (?, ?, ?, ?)');
  insertSaldo.run(1, '2026-04', 1046.41, 0);
  insertSaldo.run(2, '2026-04', 2452.80, 233.42);
  insertSaldo.run(3, '2026-04', 1017.15, 102.51);
  insertSaldo.run(4, '2026-04', 62.25, 43.88);
  insertSaldo.run(5, '2026-04', 2273.91, 0);
  insertSaldo.run(6, '2026-04', 855.33, 0);
  insertSaldo.run(7, '2026-04', 1887.27, 0);

  // Gastos mayo 2026
  const insertGasto = db.prepare(`INSERT INTO gastos (fecha, descripcion, categoria, monto, moneda, tarjeta_id, mes) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  insertGasto.run('2026-05-01', 'El Pinche', 'Comida afuera', 108.90, 'GTQ', 1, '2026-05');
  insertGasto.run('2026-05-02', 'El Pinche', 'Comida afuera', 293.70, 'GTQ', 1, '2026-05');
  insertGasto.run('2026-05-03', 'Parqueo', 'Parqueo/propinas', 15.00, 'GTQ', 2, '2026-05');
  insertGasto.run('2026-05-03', 'Supermercado', 'Comida casa', 59.00, 'GTQ', 2, '2026-05');
  insertGasto.run('2026-05-04', 'Seguro', 'Banco/comisiones', 65.00, 'GTQ', 3, '2026-05');
  insertGasto.run('2026-05-04', 'La Torre', 'Comida casa', 63.50, 'GTQ', 5, '2026-05');
  insertGasto.run('2026-05-05', 'Membresía TC', 'Banco/comisiones', 350.00, 'GTQ', 6, '2026-05');

  // Metas ahorro
  db.prepare('INSERT INTO metas_ahorro (nombre, meta, acumulado) VALUES (?, ?, ?)').run('Ahorro anual 2026', 14400, 8200);
  db.prepare('INSERT INTO metas_ahorro (nombre, meta, acumulado) VALUES (?, ?, ?)').run('Fondo de emergencia', 24000, 3500);
}

// ── Routes ───────────────────────────────────────────────────────────────────

// Tarjetas
app.get('/api/tarjetas', (req, res) => {
  const tcs = db.prepare('SELECT * FROM tarjetas ORDER BY fecha_pago ASC').all();
  res.json(tcs);
});

app.post('/api/tarjetas', (req, res) => {
  const { nombre, banco, tipo, beneficio, pct_restaurantes, pct_super, pct_gasolina, pct_plataformas, pct_resto, millas_por_q, fecha_corte, fecha_pago, color } = req.body;
  const result = db.prepare(`INSERT INTO tarjetas (nombre, banco, tipo, beneficio, pct_restaurantes, pct_super, pct_gasolina, pct_plataformas, pct_resto, millas_por_q, fecha_corte, fecha_pago, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(nombre, banco, tipo, beneficio, pct_restaurantes || 0, pct_super || 0, pct_gasolina || 0, pct_plataformas || 0, pct_resto || 0, millas_por_q || 0, fecha_corte, fecha_pago, color || '#185FA5');
  res.json({ id: result.lastInsertRowid });
});

app.put('/api/tarjetas/:id', (req, res) => {
  const { nombre, banco, tipo, beneficio, pct_restaurantes, pct_super, pct_gasolina, pct_plataformas, pct_resto, millas_por_q, fecha_corte, fecha_pago, color, activa, cancelar } = req.body;
  db.prepare(`UPDATE tarjetas SET nombre=?, banco=?, tipo=?, beneficio=?, pct_restaurantes=?, pct_super=?, pct_gasolina=?, pct_plataformas=?, pct_resto=?, millas_por_q=?, fecha_corte=?, fecha_pago=?, color=?, activa=?, cancelar=? WHERE id=?`).run(nombre, banco, tipo, beneficio, pct_restaurantes, pct_super, pct_gasolina, pct_plataformas, pct_resto, millas_por_q, fecha_corte, fecha_pago, color, activa, cancelar, req.params.id);
  res.json({ ok: true });
});

// Saldos TC por mes
app.get('/api/saldos/:mes', (req, res) => {
  const saldos = db.prepare('SELECT s.*, t.nombre, t.color, t.fecha_pago, t.cancelar FROM saldos_tc s JOIN tarjetas t ON s.tarjeta_id = t.id WHERE s.mes = ?').all(req.params.mes);
  res.json(saldos);
});

app.post('/api/saldos', (req, res) => {
  const { tarjeta_id, mes, saldo_gtq, saldo_usd } = req.body;
  db.prepare('INSERT OR REPLACE INTO saldos_tc (tarjeta_id, mes, saldo_gtq, saldo_usd) VALUES (?, ?, ?, ?)').run(tarjeta_id, mes, saldo_gtq || 0, saldo_usd || 0);
  res.json({ ok: true });
});

// Gastos
app.get('/api/gastos/:mes', (req, res) => {
  const gastos = db.prepare(`
    SELECT g.*, t.nombre as tc_nombre, t.color as tc_color, t.pct_restaurantes, t.pct_super, t.pct_gasolina, t.pct_plataformas, t.pct_resto, t.millas_por_q, t.beneficio
    FROM gastos g LEFT JOIN tarjetas t ON g.tarjeta_id = t.id
    WHERE g.mes = ? ORDER BY g.fecha DESC, g.created_at DESC
  `).all(req.params.mes);
  res.json(gastos);
});

app.post('/api/gastos', (req, res) => {
  const { fecha, descripcion, categoria, subcategoria, monto, moneda, tarjeta_id, mes, notas } = req.body;
  const result = db.prepare(`INSERT INTO gastos (fecha, descripcion, categoria, subcategoria, monto, moneda, tarjeta_id, mes, notas) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(fecha, descripcion, categoria, subcategoria || null, monto, moneda || 'GTQ', tarjeta_id || null, mes, notas || null);
  res.json({ id: result.lastInsertRowid });
});

app.put('/api/gastos/:id', (req, res) => {
  const { fecha, descripcion, categoria, monto, moneda, tarjeta_id, notas } = req.body;
  db.prepare('UPDATE gastos SET fecha=?, descripcion=?, categoria=?, monto=?, moneda=?, tarjeta_id=?, notas=? WHERE id=?').run(fecha, descripcion, categoria, monto, moneda, tarjeta_id, notas, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/gastos/:id', (req, res) => {
  db.prepare('DELETE FROM gastos WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// Ingresos
app.get('/api/ingresos/:mes', (req, res) => {
  const ing = db.prepare('SELECT * FROM ingresos WHERE mes = ?').get(req.params.mes);
  res.json(ing || { mes: req.params.mes, monto: 0, moneda: 'GTQ' });
});

app.post('/api/ingresos', (req, res) => {
  const { mes, monto, moneda, descripcion } = req.body;
  db.prepare('INSERT OR REPLACE INTO ingresos (mes, monto, moneda, descripcion) VALUES (?, ?, ?, ?)').run(mes, monto, moneda || 'GTQ', descripcion || null);
  res.json({ ok: true });
});

// Resumen del mes
app.get('/api/resumen/:mes', (req, res) => {
  const { mes } = req.params;
  const RATE = 7.78;

  const ingreso = db.prepare('SELECT * FROM ingresos WHERE mes=?').get(mes);
  const gastos = db.prepare('SELECT * FROM gastos WHERE mes=?').all(mes);
  const saldos = db.prepare('SELECT s.*, t.nombre, t.color, t.fecha_pago, t.fecha_corte, t.cancelar, t.beneficio, t.pct_restaurantes, t.pct_super, t.pct_gasolina, t.pct_plataformas, t.pct_resto, t.millas_por_q FROM saldos_tc s JOIN tarjetas t ON s.tarjeta_id=t.id WHERE s.mes=?').all(mes);
  const metas = db.prepare('SELECT * FROM metas_ahorro WHERE activa=1').all();

  let totalGTQ = 0, cashback = 0, millas = 0;
  const porCategoria = {};

  gastos.forEach(g => {
    const enGTQ = g.moneda === 'USD' ? g.monto * RATE : g.monto;
    totalGTQ += enGTQ;
    porCategoria[g.categoria] = (porCategoria[g.categoria] || 0) + enGTQ;
  });

  // Calcular cashback y millas por gasto
  const tcs = db.prepare('SELECT * FROM tarjetas').all();
  gastos.forEach(g => {
    const tc = tcs.find(t => t.id === g.tarjeta_id);
    if (!tc) return;
    const enGTQ = g.moneda === 'USD' ? g.monto * RATE : g.monto;
    if (tc.beneficio === 'cashback') {
      const cat = g.categoria;
      let pct = tc.pct_resto || 0;
      if (cat === 'Comida afuera') pct = tc.pct_restaurantes;
      else if (cat === 'Comida casa') pct = tc.pct_super;
      else if (cat === 'Gasolina') pct = tc.pct_gasolina;
      else if (cat === 'Suscripciones' || cat === 'Banco/comisiones') pct = tc.pct_plataformas;
      cashback += enGTQ * (pct / 100);
    } else if (tc.beneficio === 'millas' && tc.millas_por_q > 0) {
      millas += enGTQ * tc.millas_por_q;
    }
  });

  const totalSaldosGTQ = saldos.reduce((s, x) => s + x.saldo_gtq + (x.saldo_usd * RATE), 0);

  res.json({
    mes,
    ingreso: ingreso || { monto: 0, moneda: 'GTQ' },
    totalGastadoGTQ: totalGTQ,
    porCategoria,
    cashback: Math.round(cashback * 100) / 100,
    millas: Math.round(millas),
    totalSaldosGTQ: Math.round(totalSaldosGTQ),
    saldos,
    metas,
    gastos
  });
});

// Metas ahorro
app.get('/api/metas', (req, res) => {
  res.json(db.prepare('SELECT * FROM metas_ahorro WHERE activa=1').all());
});

app.post('/api/metas', (req, res) => {
  const { nombre, meta, acumulado } = req.body;
  const result = db.prepare('INSERT INTO metas_ahorro (nombre, meta, acumulado) VALUES (?, ?, ?)').run(nombre, meta, acumulado || 0);
  res.json({ id: result.lastInsertRowid });
});

app.put('/api/metas/:id', (req, res) => {
  const { acumulado } = req.body;
  db.prepare('UPDATE metas_ahorro SET acumulado=? WHERE id=?').run(acumulado, req.params.id);
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`Finanzas API corriendo en puerto ${PORT}`));
