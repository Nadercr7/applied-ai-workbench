function orderSize(demand,stock,buffer,incoming,weeks){
 const valid=[demand,stock,buffer,incoming,weeks].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=100000000)
 return valid&&weeks>=1&&weeks<=12?Math.max(0,demand*weeks+buffer-stock-incoming):'—'
}

function slotTime(day,time,zone){
 const instant=new Date(day+'T'+time+':00Z')
 return new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:zone}).format(instant)+' · '+zone
}

function uniquePapers(rows){
 const seen=new Set()
 return rows.filter(([,doi])=>{
  if(typeof doi!=='string'||!/^10\.\d{4,9}\/\S+$/.test(doi)||seen.has(doi.toLowerCase()))return false
  seen.add(doi.toLowerCase())
  return true
 })
}
