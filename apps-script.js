// ============================================================
// COLE ESTE CÓDIGO NO GOOGLE APPS SCRIPT DA SUA PLANILHA
// Instruções: Extensions > Apps Script > Cole aqui > Deploy
// ============================================================

const SHEET_NAME = 'Dados';

function doGet(e) {
  const action = (e.parameter && e.parameter.action) || 'getData';
  let result;
  try {
    if (action === 'getData') {
      result = getData();
    } else if (action === 'save') {
      result = saveData(JSON.parse(decodeURIComponent(e.parameter.data)));
    } else if (action === 'delete') {
      result = deleteData(e.parameter.id);
    } else {
      result = { error: 'Ação desconhecida: ' + action };
    }
  } catch (err) {
    result = { error: err.toString() };
  }
  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      'id','ano','mes','semana',
      'leads','agend','atend','receita',
      'investTrafego','custoAtend',
      'meta_leads','meta_agend','meta_atend','meta_receita',
      'equipe'
    ]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getData() {
  const sheet = getOrCreateSheet();
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return { data: [] };

  const headers = data[0];
  const rows = data.slice(1)
    .filter(row => row[0] !== '')
    .map(row => {
      const obj = {};
      headers.forEach((h, i) => { obj[h] = row[i]; });
      try { obj.equipe = JSON.parse(obj.equipe || '[]'); } catch { obj.equipe = []; }
      obj.metas = {
        leads:   Number(obj.meta_leads  || 0),
        agend:   Number(obj.meta_agend  || 0),
        atend:   Number(obj.meta_atend  || 0),
        receita: Number(obj.meta_receita|| 0),
      };
      obj.id          = String(obj.id);
      obj.ano         = Number(obj.ano);
      obj.semana      = Number(obj.semana);
      obj.leads       = Number(obj.leads);
      obj.agend       = Number(obj.agend);
      obj.atend       = Number(obj.atend);
      obj.receita     = Number(obj.receita);
      obj.investTrafego = Number(obj.investTrafego);
      obj.custoAtend  = Number(obj.custoAtend);
      return obj;
    });

  return { data: rows };
}

function saveData(row) {
  const sheet = getOrCreateSheet();
  const allData = sheet.getDataRange().getValues();
  const rowData = [
    String(row.id),
    Number(row.ano),
    row.mes,
    Number(row.semana),
    Number(row.leads       || 0),
    Number(row.agend       || 0),
    Number(row.atend       || 0),
    Number(row.receita     || 0),
    Number(row.investTrafego || 0),
    Number(row.custoAtend  || 0),
    Number((row.metas && row.metas.leads)   || 0),
    Number((row.metas && row.metas.agend)   || 0),
    Number((row.metas && row.metas.atend)   || 0),
    Number((row.metas && row.metas.receita) || 0),
    JSON.stringify(row.equipe || []),
  ];

  const existingIdx = allData.findIndex((r, i) => i > 0 && String(r[0]) === String(row.id));
  if (existingIdx > 0) {
    sheet.getRange(existingIdx + 1, 1, 1, rowData.length).setValues([rowData]);
  } else {
    sheet.appendRow(rowData);
  }
  return { success: true };
}

function deleteData(id) {
  const sheet = getOrCreateSheet();
  const allData = sheet.getDataRange().getValues();
  const idx = allData.findIndex((r, i) => i > 0 && String(r[0]) === String(id));
  if (idx > 0) sheet.deleteRow(idx + 1);
  return { success: true };
}
