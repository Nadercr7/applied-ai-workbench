/** Bound script for a blank test spreadsheet. No email service is used.
 * Leads columns: ID | Name | Topic | Due (ISO text) | Status | Draft | Approve | Result
 * Use Insert > Checkbox for column G. The test inbox is another sheet.
 */
function onEdit(e) {
  const sheet=e.range.getSheet()
  if(sheet.getName()!=='Leads'||e.range.getColumn()>7)return
  const first=Math.max(2,e.range.getRow())
  if(e.range.getLastRow()<first)return
  if(e.range.getColumn()<7||e.range.getNumRows()!==1||e.range.getNumColumns()!==1){
    sheet.getRange(first,7,e.range.getLastRow()-first+1).uncheck()
    return
  }
  if(e.value!=='TRUE')return
  const lock=LockService.getDocumentLock()
  lock.waitLock(10000)
  try{
    const book=e.source
    const rows=sheet.getDataRange().getDisplayValues().slice(1)
    const today=Utilities.formatDate(new Date(),book.getSpreadsheetTimeZone(),'yyyy-MM-dd')
    const box=book.getSheetByName('Test inbox')||book.insertSheet('Test inbox')
    if(!box.getLastRow())box.appendRow(['ID','Approved draft','Local test date'])
    const processed=box.getDataRange().getDisplayValues().slice(1).map(r=>r[0])
    const [id,,,,,body]=rows[first-2]
    const state=eligibility(rows,first-2,today,processed)
    if(state==='Approved'){
      const literal=String(body).replace(/^([=+@-])/,"'$1")
      box.appendRow([id,literal,today])
    }
    sheet.getRange(first,8).setValue(state)
    sheet.getRange(first,7).uncheck()
    SpreadsheetApp.flush()
  }finally{lock.releaseLock()}
}

function eligibility(rows,index,today,processed){
  const [id,name,topic,due,status,body]=rows[index]
  if(!/^[A-Za-z0-9_-]+$/.test(id)||!name||!topic||!body.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(due))return 'Check data'
  const date=new Date(due+'T00:00:00Z')
  if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==due)return 'Check data'
  if(status!=='open'||rows.some(r=>r[0]===id&&r[4]!=='open'))return 'Suppressed'
  if(processed.includes(id))return 'Already reviewed'
  if(due>today)return 'Scheduled'
  if(rows.findIndex(r=>r[0]===id&&r[3]<=today)!==index)return 'Duplicate'
  return 'Approved'
}
