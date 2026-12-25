/**
 * Adds website orders to this Google Sheet.
 * @OnlyCurrentDoc
 */
var SITE = "https://coresupply-distribution.pages.dev";
var COLUMNS = ["Order no.", "Date", "Status", "Product", "Quantity", "Unit", "Other details",
  "Name", "Shop or company", "Phone", "City", "Address"];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sent = JSON.parse(e.postData.contents);
    var reply = UrlFetchApp.fetch(SITE + "/api/order-check?id=" + encodeURIComponent(sent.id) +
      "&key=" + encodeURIComponent(sent.key), { muteHttpExceptions: true });
    if (reply.getResponseCode() !== 200) return answer("not found");
    var o = JSON.parse(reply.getContentText());
    var sheet = ordersSheet();
    var number = "CSD-" + (1000 + o.id);
    var last = sheet.getLastRow();
    var known = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getValues().map(String) : [];
    if (known.indexOf(number) === -1) {
      var row = [number, new Date(o.created_at.replace(" ", "T") + "Z"), "New", text(o.product), o.quantity,
        text(o.unit), text(o.notes), text(o.name), text(o.shop), text(o.phone), text(o.city), text(o.address)];
      sheet.appendRow(row);
    }
    return answer("saved");
  } finally {
    lock.releaseLock();
  }
}

// Stops a customer's text from being read as a formula
function text(value) {
  return value ? "'" + value : "";
}

function answer(message) {
  return ContentService.createTextOutput(message);
}

function ordersSheet() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName("Orders");
  if (sheet) return sheet;
  sheet = book.insertSheet("Orders", 0);
  sheet.getRange(1, 1, 1, COLUMNS.length).setValues([COLUMNS]).setFontWeight("bold").setBackground("#F2B53A");
  sheet.setFrozenRows(1);
  sheet.getRange("B2:B").setNumberFormat("dd mmm yyyy, h:mm am/pm");
  sheet.getRange("C2:C").setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(["New", "Confirmed", "Sent", "Delivered", "Cancelled"], true).setAllowInvalid(true).build());
  [90, 160, 100, 180, 80, 80, 200, 150, 160, 140, 110, 260].forEach(function (w, i) { sheet.setColumnWidth(i + 1, w); });
  return sheet;
}

// Run this once from the editor: it makes the Orders sheet and asks for permission
function setup() {
  ordersSheet();
  UrlFetchApp.fetch(SITE + "/robots.txt");
}
