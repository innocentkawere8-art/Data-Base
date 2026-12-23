const $=s=>document.querySelector(s),money=n=>'UGX '+Math.round(n||0).toLocaleString('en-UG'),today=new Date().toISOString().slice(0,10);
const initial={products:[{id:1,name:'Quick Boost',cat:'Poultry',pack:'200g',trade:8000,retail:10000,stock:85,reorder:20,image:'assets/products/quick-boost.jpg'},{id:2,name:'Quick Boost',cat:'Poultry',pack:'500g',trade:20000,retail:23000,stock:42,reorder:15,image:'assets/products/quick-boost.jpg'},{id:3,name:'Quick Boost',cat:'Poultry',pack:'1kg',trade:36000,retail:40000,stock:9,reorder:12,image:'assets/products/quick-boost.jpg'},{id:4,name:'Livestock Mineral Mix',cat:'Livestock',pack:'1kg',trade:18000,retail:22000,stock:34,reorder:10,image:''}],customers:[{name:'Green Valley Farm',type:'Farm',phone:'0700000001'},{name:'Kampala Agro Supplies',type:'Distributor',phone:'0700000002'},{name:'John Farmers Group',type:'Farmers group',phone:'0700000003'},{name:'Sunrise Poultry Farm',type:'Farm',phone:'0700000004'}],suppliers:[{name:'Animal Nutrition Wholesalers',phone:'0701111111',balance:0}],sales:[{date:'2026-11-02',ref:'INV-001',customer:'Green Valley Farm',product:'Quick Boost 500g',cat:'Poultry',qty:12,total:276000,paid:276000},{date:'2026-11-08',ref:'INV-002',customer:'Kampala Agro Supplies',product:'Quick Boost 1kg',cat:'Poultry',qty:20,total:720000,paid:500000},{date:'2026-11-14',ref:'INV-003',customer:'John Farmers Group',product:'Livestock Mineral Mix 1kg',cat:'Livestock',qty:15,total:330000,paid:330000}],purchases:[{date:'2026-11-04',supplier:'Animal Nutrition Wholesalers',product:'Quick Boost 200g',qty:50,cost:6000,total:300000}],expenses:[{date:'2026-11-03',category:'Transport',description:'Delivery fuel',amount:85000}],enquiries:[{date:'2026-11-18',customer:'New Hope Farm',source:'WhatsApp',status:'Open'},{date:'2026-11-19',customer:'Kira Agro Shop',source:'Social media',status:'Converted'}],quotes:[{date:'2026-11-19',customer:'Kira Agro Shop',amount:450000,status:'Accepted'},{date:'2026-11-21',customer:'New Hope Farm',amount:280000,status:'Pending'}],gifts:[{date:'2026-11-01',customer:'Green Valley Farm',gift:'Branded gift hamper',reason:'Best customer',value:80000,status:'Issued'}],staff:[{name:'Director',role:'Director',access:'Full oversight'},{name:'Operations Manager',role:'Manager',access:'Operations and reports'},{name:'Sales Officer',role:'Sales',access:'Customers and sales'}],employees:[],payroll:[]};
let db;try{db=JSON.parse(localStorage.nexusBlessed)||structuredClone(initial)}catch{db=structuredClone(initial)}
db.employees=Array.isArray(db.employees)?db.employees:[];db.payroll=Array.isArray(db.payroll)?db.payroll:[];
['journals','warehouses','stockMovements','attendance','leaveRequests','deliveries','returns','tickets','assets','approvals'].forEach(k=>{db[k]=Array.isArray(db[k])?db[k]:[]});
// Add the supplied official product catalogue without replacing existing browser records.
const suppliedProducts=[
{name:'Methoptus',cat:'Poultry',pack:'1 Litre',trade:0,retail:0,stock:0,reorder:10,image:'assets/products/methoptus.jpg'},
{name:'Methoptus',cat:'Poultry',pack:'500 ml',trade:0,retail:0,stock:0,reorder:10,image:'assets/products/methoptus.jpg'},
{name:'Methoptus',cat:'Poultry',pack:'100 ml',trade:0,retail:0,stock:0,reorder:10,image:'assets/products/methoptus.jpg'},
{name:'Coccibloc',cat:'Poultry',pack:'Bottle',trade:0,retail:0,stock:0,reorder:10,image:'assets/products/coccibloc.jpg'},
{name:'Chick Boost',cat:'Poultry',pack:'200 g',trade:0,retail:0,stock:0,reorder:10,image:'assets/products/chick-boost.jpg'},
{name:'Electro-Vit Glucose',cat:'Poultry',pack:'200 g',trade:0,retail:0,stock:0,reorder:10,image:'assets/products/electro-vit-glucose.jpg'}
];
db.products=db.products||[];
db.products.forEach(p=>{if(!p.image&&p.name==='Quick Boost')p.image='assets/products/quick-boost.jpg'});
suppliedProducts.forEach(p=>{if(!db.products.some(x=>x.name===p.name&&x.pack===p.pack))db.products.push({...p,id:Date.now()+Math.random()})});
// Preserve previously entered invoice payments as opening payment-history records.
// Existing sales are never deleted or duplicated; new instalments are added to the same invoice.
(db.sales||[]).forEach(s=>{
  if(!Array.isArray(s.payments)){
    const prior=Number(s.paid||0);
    s.payments=prior>0?[{id:'legacy-'+(s.ref||s.date||'invoice'),date:s.date||today,amount:prior,method:'Previously recorded',reference:'',note:'Amount already recorded on the original invoice'}]:[];
  }
  s.paid=s.payments.reduce((total,p)=>total+Number(p.amount||0),0);
});

const save=()=>{localStorage.nexusBlessed=JSON.stringify(db);render()},sum=(a,k)=>a.reduce((s,x)=>s+Number(x[k]||0),0),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(t){$('#toast').textContent=t;$('#toast').style.display='block';setTimeout(()=>$('#toast').style.display='none',2300)}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>showPage(b.dataset.p,b));
const extraConfig={
 accounting:{title:'Accounting & Ledger',desc:'Manual double-entry journal register and local trial-balance preview.',button:'＋ Add journal entry',key:'journals',fields:[['date','Entry date','date'],['reference','Reference','text'],['memo','Description','text'],['debitAccount','Debit account','select:Cash at Bank|Cash on Hand|Accounts Receivable|Inventory|Accounts Payable|Sales Revenue|Cost of Sales|Salaries Expense|Rent Expense|Transport Expense|Capital'],['creditAccount','Credit account','select:Cash at Bank|Cash on Hand|Accounts Receivable|Inventory|Accounts Payable|Sales Revenue|Cost of Sales|Salaries Expense|Rent Expense|Transport Expense|Capital'],['amount','Amount UGX','number']]},
 warehouses:{title:'Warehouses & Stock Locations',desc:'Register storage locations and monitor location-level stock movements.',button:'＋ Add warehouse',key:'warehouses',fields:[['code','Warehouse code','text'],['name','Warehouse name','text'],['location','Physical location','text'],['manager','Responsible person','text'],['status','Status','select:Active|Inactive']]},
 attendance:{title:'Employee Attendance',desc:'Record daily attendance. This register is not yet connected to payroll calculations.',button:'＋ Record attendance',key:'attendance',fields:[['date','Date','date'],['employee','Employee','employee'],['status','Attendance status','select:Present|Absent|Late|Half day|Off duty'],['checkIn','Check-in time','time'],['checkOut','Check-out time','time'],['note','Note','text']]},
 leave:{title:'Leave Management',desc:'Submit and track leave requests and approval status.',button:'＋ New leave request',key:'leaveRequests',fields:[['employee','Employee','employee'],['leaveType','Leave type','select:Annual|Sick|Maternity|Paternity|Compassionate|Unpaid|Other'],['startDate','Start date','date'],['endDate','End date','date'],['reason','Reason','text'],['status','Status','select:Pending|Approved|Rejected']]},
 deliveries:{title:'Distribution & Deliveries',desc:'Track dispatches, delivery assignments and fulfilment status.',button:'＋ Create delivery',key:'deliveries',fields:[['date','Dispatch date','date'],['reference','Delivery reference','text'],['customer','Customer','customer'],['address','Delivery address','text'],['driver','Driver / rider','text'],['vehicle','Vehicle / registration','text'],['status','Delivery status','select:Pending|Dispatched|In transit|Delivered|Failed']]},
 returns:{title:'Returns & Refunds',desc:'Register returned products and record inspection and resolution.',button:'＋ Record return',key:'returns',fields:[['date','Return date','date'],['reference','Invoice / reference','text'],['customer','Customer','customer'],['product','Product','product'],['qty','Quantity returned','number'],['reason','Reason','select:Damaged|Expired|Wrong item|Quality concern|Other'],['resolution','Resolution','select:Pending inspection|Restock|Replace|Refund|Credit note|Rejected']]},
 support:{title:'Customer Support Centre',desc:'Log complaints, questions and follow-up actions.',button:'＋ Open support ticket',key:'tickets',fields:[['date','Date opened','date'],['customer','Customer','customer'],['subject','Subject','text'],['category','Category','select:Product enquiry|Delivery|Payment|Quality complaint|Technical support|Other'],['priority','Priority','select:Low|Normal|High|Urgent'],['status','Status','select:Open|In progress|Resolved|Closed'],['assignedTo','Assigned to','text']]},
 assets:{title:'Fixed Asset Register',desc:'Track company equipment, vehicles and other long-term assets.',button:'＋ Register asset',key:'assets',fields:[['assetCode','Asset code','text'],['name','Asset name','text'],['category','Category','select:Vehicle|Computer|Office equipment|Furniture|Building|Other'],['purchaseDate','Purchase date','date'],['cost','Acquisition cost UGX','number'],['location','Location','text'],['custodian','Custodian','text'],['status','Status','select:In use|Under maintenance|Disposed']]},
 approvals:{title:'Approvals Centre',desc:'Track requests awaiting management review. This local register does not yet enforce approval permissions.',button:'＋ Submit request',key:'approvals',fields:[['date','Request date','date'],['requestType','Request type','select:Purchase|Expense|Leave|Stock adjustment|Customer credit|Refund|Other'],['requestedBy','Requested by','text'],['description','Description','text'],['amount','Amount UGX (if applicable)','number'],['status','Status','select:Pending|Approved|Rejected'],['reviewedBy','Reviewed by','text']]}
};
function mountExtraModules(){const host=$('#extraModules');if(!host)return;host.innerHTML=Object.entries(extraConfig).map(([id,c])=>`<section id="${id}" class="page"><div class="sectionhead"><div><h2>${c.title}</h2><p class="muted">${c.desc}</p></div><button class="red" onclick="modal('${id}')">${c.button}</button></div><div id="${id}stats" class="cards"></div><article><div id="${id}list"></div></article>${id==='accounting'?'<article><h3>Trial balance preview</h3><p class="muted">Calculated from entries saved in this browser only. Not a posted PostgreSQL ledger or audited financial statement.</p><div id="trialBalance"></div></article>':''}</section>`).join('');}
function showPage(id,button){document.querySelectorAll('#nav button').forEach(x=>x.classList.toggle('on',x===button));document.querySelectorAll('.page').forEach(x=>x.classList.remove('show'));$('#'+id)?.classList.add('show');$('#heading').textContent=button?.textContent||extraConfig[id]?.title||id;$('#sidebar').classList.remove('open')}
function card(a,b,c){return `<div class="card"><small>${a}</small><strong>${b}</strong><em>${c}</em></div>`}
function tbl(headers,rows){return `<div class="tablewrap"><table><thead><tr>${headers.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function custStats(){return db.customers.map(c=>{let s=db.sales.filter(x=>x.customer===c.name);return {...c,purchases:sum(s,'total'),paid:sum(s,'paid'),orders:s.length,balance:sum(s,'total')-sum(s,'paid')}}).sort((a,b)=>b.purchases-a.purchases)}
const chartPalette=['#26764d','#c6a15b','#6d9d82','#d5b878'];
function monthSeries(){const n=Number($('#periodFilter')?.value||12),cat=$('#categoryFilter')?.value||'all',arr=[];for(let i=n-1;i>=0;i--){let d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');const sales=db.sales.filter(x=>(x.date||'').startsWith(key)&&(cat==='all'||(x.cat||'Other')===cat));const purchases=db.purchases.filter(x=>(x.date||'').startsWith(key));const expenses=db.expenses.filter(x=>(x.date||'').startsWith(key));const revenue=sum(sales,'total'),cost=sum(purchases,'total')+sum(expenses,'amount');arr.push({key,label:d.toLocaleDateString('en',{month:'short'}),revenue,cost,result:revenue-cost})}return arr}
function svgBar(data){const W=820,H=280,L=62,R=18,T=18,B=42,plot=H-T-B,max=Math.max(1,...data.flatMap(x=>[x.revenue,x.cost]))*1.18,step=(W-L-R)/data.length,bw=Math.min(20,step*.28);let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly sales revenue and recorded costs bar chart">`;for(let i=0;i<=4;i++){let y=T+plot*i/4,v=max*(1-i/4);s+=`<line x1="${L}" y1="${y}" x2="${W-R}" y2="${y}" stroke="#edf1ec"/><text x="${L-9}" y="${y+4}" text-anchor="end" fill="#87938a" font-size="10">${compact(v)}</text>`}data.forEach((d,i)=>{let cx=L+step*i+step/2,h1=d.revenue/max*plot,h2=d.cost/max*plot;s+=`<rect x="${cx-bw-2}" y="${T+plot-h1}" width="${bw}" height="${h1}" rx="4" fill="#26764d"><title>${d.label}: Sales ${money(d.revenue)}</title></rect><rect x="${cx+2}" y="${T+plot-h2}" width="${bw}" height="${h2}" rx="4" fill="#c6a15b"><title>${d.label}: Costs ${money(d.cost)}</title></rect><text x="${cx}" y="${H-14}" text-anchor="middle" fill="#77847c" font-size="10">${d.label}</text>`});return s+'</svg>'}
function svgLine(data){const W=600,H=270,L=68,R=18,T=20,B=42,plot=H-T-B,vals=data.map(x=>x.result),lo=Math.min(0,...vals),hi=Math.max(1,...vals),span=Math.max(1,hi-lo)*1.18,step=(W-L-R)/Math.max(1,data.length-1),y=v=>T+(hi*1.08-v)/span*plot;let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly estimated operating result line chart">`;for(let i=0;i<=4;i++){let v=hi*1.08-span*i/4,yy=y(v);s+=`<line x1="${L}" y1="${yy}" x2="${W-R}" y2="${yy}" stroke="#edf1ec"/><text x="${L-8}" y="${yy+4}" text-anchor="end" fill="#87938a" font-size="10">${compact(v)}</text>`}let pts=data.map((d,i)=>`${L+step*i},${y(d.result)}`).join(' ');s+=`<polyline points="${pts}" fill="none" stroke="#26764d" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;data.forEach((d,i)=>{let x=L+step*i,yy=y(d.result);s+=`<circle cx="${x}" cy="${yy}" r="4.5" fill="#c6a15b" stroke="#fff" stroke-width="2"><title>${d.label}: Estimated result ${money(d.result)}</title></circle><text x="${x}" y="${H-14}" text-anchor="middle" fill="#77847c" font-size="10">${d.label}</text>`});return s+'</svg>'}
function compact(v){let a=Math.abs(v);return a>=1e6?(v/1e6).toFixed(1)+'m':a>=1e3?(v/1e3).toFixed(0)+'k':Math.round(v).toString()}
function donutSVG(items){const total=items.reduce((a,x)=>a+x.v,0),circ=2*Math.PI*72;let offset=0,segments='';items.forEach((it,i)=>{if(!total||it.v<=0)return;const len=it.v/total*circ;segments+=`<circle cx="100" cy="100" r="72" fill="none" stroke="${chartPalette[i%chartPalette.length]}" stroke-width="27" stroke-dasharray="${len} ${circ-len}" stroke-dashoffset="${-offset}" transform="rotate(-90 100 100)"><title>${it.label}: ${money(it.v)}</title></circle>`;offset+=len});return `<svg viewBox="0 0 200 200" role="img" aria-label="${items.map(x=>x.label).join(', ')} doughnut chart">${segments}<circle cx="100" cy="100" r="48" fill="white"/><text x="100" y="96" text-anchor="middle" fill="#123d2b" font-size="13" font-weight="700">${compact(total)}</text><text x="100" y="113" text-anchor="middle" fill="#77847c" font-size="9">UGX TOTAL</text></svg>`}
function renderAnalytics(){const data=monthSeries();$('#barChart').innerHTML=svgBar(data);$('#lineChart').innerHTML=svgLine(data);const cat=$('#categoryFilter')?.value||'all';const categoryItems=['Poultry','Livestock','Other'].map(k=>({label:k,v:sum(db.sales.filter(x=>(x.cat||'Other')===k),'total')})).filter(x=>cat==='all'||x.label===cat);const paid=sum(db.sales,'paid'),due=Math.max(0,sum(db.sales,'total')-paid);drawDonut('#categoryChart',categoryItems);drawDonut('#paymentChart',[{label:'Collected',v:paid},{label:'Outstanding',v:due}]);const productMap={};db.sales.filter(s=>cat==='all'||(s.cat||'Other')===cat).forEach(s=>{const k=s.product||'Unspecified';productMap[k]=(productMap[k]||0)+Number(s.total||0)});const best=Object.entries(productMap).sort((a,b)=>b[1]-a[1]).slice(0,5),mx=Math.max(1,...best.map(x=>x[1]));$('#productChart').innerHTML=best.length?best.map(([name,v])=>`<div class="product-item"><span>${esc(name)}</span><div class="product-track"><i style="width:${v/mx*100}%"></i></div><b>${compact(v)}</b></div>`).join(''):'<p class="muted">No sales recorded yet.</p>'}
function drawDonut(sel,items){const el=$(sel),total=items.reduce((a,x)=>a+x.v,0);el.innerHTML=donutSVG(items)+`<div class="donut-legend">${items.map((x,i)=>`<span><i style="background:${chartPalette[i%chartPalette.length]}"></i>${esc(x.label)} · ${total?Math.round(x.v/total*100):0}%</span>`).join('')}</div>`}
function render(){let rev=sum(db.sales,'total'),paid=sum(db.sales,'paid'),bal=rev-paid,exp=sum(db.expenses,'amount'),purch=sum(db.purchases,'total'),profit=rev-purch-exp;
$('#stats').innerHTML=[card('Sales value',money(rev),'Recorded sales revenue'),card('Cash collected',money(paid),'Payments received'),card('Customer balances',money(bal),'Outstanding receivables'),card('Estimated result',money(profit),'Sales less purchases & expenses')].join('');renderAnalytics();
$('#top').innerHTML=custStats().slice(0,5).map((c,i)=>`<div class="row"><span>#${i+1} ${esc(c.name)} · ${c.orders} orders</span><b>${money(c.purchases)}</b></div>`).join('');$('#low').innerHTML=db.products.filter(p=>p.stock<=p.reorder).map(p=>`<div class="row"><span>${esc(p.name)} ${esc(p.pack)}</span><b class="bad">${p.stock} left</b></div>`).join('')||'No low stock';$('#recent').innerHTML=tbl(['Date','Invoice','Customer','Amount','Payment'],db.sales.slice().reverse().slice(0,5).map(s=>[s.date,s.ref,esc(s.customer),money(s.total),s.paid>=s.total?'Paid':'Part paid']));
const q=($('#ps')?.value||'').toLowerCase(),chosen=$('#pc')?.value||'';
const visibleProducts=db.products.filter(p=>(!chosen||p.cat===chosen)&&(`${p.name} ${p.pack} ${p.cat}`).toLowerCase().includes(q));
$('#productGallery').innerHTML=visibleProducts.map(p=>`<article class="product-card"><div class="product-photo">${p.image?`<img src="${esc(p.image)}" alt="${esc(p.name)} ${esc(p.pack)} product photo" loading="lazy" onerror="this.parentElement.classList.add('no-photo');this.remove()">`:'<div class="product-placeholder">BLESSED<br>SUPPROVET</div>'}<span class="product-category">${esc(p.cat||'Other')}</span></div><div class="product-info"><h4>${esc(p.name)}</h4><p>${esc(p.pack||'Pack size not set')}</p><div class="product-prices"><span>Trade <b>${money(p.trade)}</b></span><span>Retail <b>${money(p.retail)}</b></span></div><div class="product-stock"><span>Stock available</span><b>${Number(p.stock||0)} units</b></div></div></article>`).join('')||'<p class="muted">No matching products found.</p>';
$('#products').innerHTML=tbl(['Product','Category','Pack','Trade','Retail','Stock','Reorder'],visibleProducts.map(p=>[esc(p.name),p.cat,esc(p.pack),money(p.trade),money(p.retail),p.stock,p.reorder]));$('#saleslist').innerHTML=tbl(['Date','Ref','Customer','Product','Qty','Total','Paid','Balance'],db.sales.map(s=>[s.date,s.ref,esc(s.customer),esc(s.product),s.qty,money(s.total),money(s.paid),money(s.total-s.paid)]));
const openSales=db.sales.filter(s=>Number(s.total||0)-Number(s.paid||0)>0.0001);
const openBalance=openSales.reduce((a,s)=>a+Math.max(0,Number(s.total||0)-Number(s.paid||0)),0);
const partClients=[...new Set(openSales.map(s=>s.customer))];
const partInvoices=openSales.filter(s=>Number(s.paid||0)>0).length;
$('#paymentstats').innerHTML=[
 card('Outstanding balances',money(openBalance),'Amount still owed by customers'),
 card('Clients with balances',partClients.length,'Customers with unpaid invoices'),
 card('Part-paid invoices',partInvoices,'Invoices with at least one payment'),
 card('Payments recorded',money(db.sales.reduce((a,s)=>a+Number(s.paid||0),0)),'Total received against sales')
].join('');
const clientRows=partClients.map(name=>{
 const invoices=openSales.filter(s=>s.customer===name);
 const all=db.sales.filter(s=>s.customer===name);
 return [esc(name),invoices.length,money(sum(all,'total')),money(sum(all,'paid')),money(invoices.reduce((a,s)=>a+Math.max(0,Number(s.total||0)-Number(s.paid||0)),0))];
});
$('#paymentcustomers').innerHTML=clientRows.length?tbl(['Client','Open invoices','Total billed','Total paid','Outstanding'],clientRows):'<p class="muted">No customers currently have outstanding balances.</p>';
$('#outstandinginvoices').innerHTML=openSales.length?tbl(['Date','Invoice','Client','Invoice total','Paid so far','Remaining balance','Status'],openSales.map(s=>[esc(s.date||''),esc(s.ref||''),esc(s.customer||''),money(s.total),money(s.paid),money(Math.max(0,s.total-s.paid)),Number(s.paid)>0?'Partially paid':'Unpaid'])):'<p class="muted">All recorded invoices are fully paid.</p>';
const history=db.sales.flatMap(s=>(s.payments||[]).map(p=>({date:p.date||s.date,ref:s.ref,customer:s.customer,amount:Number(p.amount||0),method:p.method||'Not specified',reference:p.reference||'',note:p.note||''}))).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
$('#paymenthistory').innerHTML=history.length?tbl(['Date','Invoice','Client','Amount received','Method','Payment reference'],history.map(p=>[esc(p.date||''),esc(p.ref||''),esc(p.customer||''),money(p.amount),esc(p.method),esc(p.reference)])):'<p class="muted">No payments have been recorded yet.</p>';
$('#purchases').innerHTML=tbl(['Date','Supplier','Product','Qty','Unit cost','Total'],db.purchases.map(p=>[p.date,esc(p.supplier),esc(p.product),p.qty,money(p.cost),money(p.total)]));$('#suppliers').innerHTML=db.suppliers.map(s=>`<div class="row">${esc(s.name)} · ${esc(s.phone)}<b>${money(s.balance)}</b></div>`).join('');
$('#customerlist').innerHTML=tbl(['Customer','Type','Phone','Purchases','Outstanding'],custStats().map(c=>[esc(c.name),c.type,c.phone,money(c.purchases),money(c.balance)]));$('#enquiries').innerHTML=['Open','Converted','Closed'].map(s=>`<div class="row">${s}<b>${db.enquiries.filter(x=>x.status===s).length}</b></div>`).join('');$('#quotes').innerHTML=['Pending','Accepted','Rejected'].map(s=>`<div class="row">${s}<b>${db.quotes.filter(x=>x.status===s).length}</b></div>`).join('');
$('#ranking').innerHTML=tbl(['Rank','Customer','Purchase value','Orders','Outstanding','Review'],custStats().slice(0,10).map((c,i)=>[i+1,esc(c.name),money(c.purchases),c.orders,money(c.balance),c.balance>c.purchases*.1?'Review debt':'Good standing']));$('#giftlist').innerHTML=tbl(['Date','Customer','Gift','Reason','Value','Status'],db.gifts.map(g=>[g.date,esc(g.customer),esc(g.gift),esc(g.reason),money(g.value),g.status]));$('#financestats').innerHTML=[card('Sales',money(rev),'Income'),card('Purchases',money(purch),'Procurement'),card('Expenses',money(exp),'Operating costs'),card('Estimated result',money(profit),'Indicative only')].join('');$('#expenses').innerHTML=tbl(['Date','Category','Description','Amount'],db.expenses.map(e=>[e.date,e.category,esc(e.description),money(e.amount)]));
$('#marketingstats').innerHTML=[card('Enquiries',db.enquiries.length,'Prospects'),card('Quotations',db.quotes.length,'Prepared'),card('Accepted',db.quotes.filter(q=>q.status==='Accepted').length,'Approved quotations'),card('Quote value',money(sum(db.quotes,'amount')),'All quotations')].join('');let src={};db.enquiries.forEach(e=>src[e.source]=(src[e.source]||0)+1);$('#sources').innerHTML=Object.entries(src).map(([k,v])=>`<p>${esc(k)} · ${v}</p><div class="bar"><i style="width:${v/Math.max(1,...Object.values(src))*100}%"></i></div>`).join('');$('#conversion').innerHTML=['Accepted','Pending','Rejected'].map(s=>`<div class="row">${s}<b>${db.quotes.filter(q=>q.status===s).length}</b></div>`).join('');
$('#reportstats').innerHTML=[card('Sales',money(rev),'Recorded'),card('Purchases',money(purch),'Recorded'),card('Expenses',money(exp),'Recorded'),card('Receivables',money(bal),'Outstanding'),card('Stock value',money(sum(db.products.map(p=>({v:p.stock*p.trade})),'v')),'At trade price'),card('Customer rewards',db.gifts.length,'Recognition records')].join('');$('#stafflist').innerHTML=tbl(['Name','Role','Access'],db.staff.map(s=>[esc(s.name),s.role,esc(s.access)]));
const activeEmployees=db.employees.filter(e=>e.status!=='Inactive');
const currentMonth=new Date().toISOString().slice(0,7);
const monthPayroll=db.payroll.filter(p=>p.month===currentMonth);
const monthNet=sum(monthPayroll,'net');
const unpaidPayroll=monthPayroll.filter(p=>p.status!=='Paid');
$('#payrollstats').innerHTML=[
 card('Employees',db.employees.length,'All registered employees'),
 card('Active employees',activeEmployees.length,'Currently active'),
 card('This month payroll',money(monthNet),'Net salary prepared for '+currentMonth),
 card('Unpaid salaries',money(sum(unpaidPayroll,'net')),'Pending payment this month')
].join('');
$('#employeelist').innerHTML=db.employees.length?tbl(['Employee ID','Employee','Department / Role','Phone','Monthly basic salary','Status'],db.employees.map(e=>[esc(e.employeeId),esc(e.name),esc(e.role),esc(e.phone||''),money(e.monthlySalary),esc(e.status||'Active')])):'<p class="muted">No employees registered yet. Add your first employee to begin.</p>';
$('#payrolllist').innerHTML=db.payroll.length?tbl(['Month','Employee','Basic salary','Allowances','Deductions','Net salary','Status','Payment details','Action'],db.payroll.slice().sort((a,b)=>(b.month||'').localeCompare(a.month||'')).map((p,i)=>[esc(p.month),esc(p.employeeName),money(p.basic),money(p.allowances),money(p.deductions),money(p.net),p.status==='Paid'?'<span class="pay-status paid">Paid</span>':'<span class="pay-status pending">Pending</span>',p.status==='Paid'?esc((p.paidDate||'')+' · '+(p.method||'')+' '+(p.reference||'')):'Not yet paid',p.status==='Paid'?'—':`<button type="button" onclick="modal('payrollPayment','${esc(p.id)}')">Mark paid</button>`])):'<p class="muted">No monthly payroll records yet.</p>';

Object.entries(extraConfig).forEach(([id,c])=>{const rows=db[c.key]||[];$('#'+id+'stats').innerHTML=[card('Records',rows.length,'Saved in this browser'),card('Module',c.title,'Operational register')].join('');
 if(id==='accounting'){
  const balances={};rows.forEach(j=>{balances[j.debitAccount]=(balances[j.debitAccount]||0)+Number(j.amount||0);balances[j.creditAccount]=(balances[j.creditAccount]||0)-Number(j.amount||0)});
  $('#'+id+'list').innerHTML=rows.length?tbl(['Date','Reference','Description','Debit account','Credit account','Amount','Status'],rows.map(j=>[esc(j.date),esc(j.reference),esc(j.memo),esc(j.debitAccount),esc(j.creditAccount),money(j.amount),esc(j.status)])):'<p class="muted">No journal entries yet. Create entries only from verified source documents.</p>';
  $('#trialBalance').innerHTML=Object.keys(balances).length?tbl(['Account','Net balance','Side'],Object.entries(balances).sort((a,b)=>a[0].localeCompare(b[0])).map(([a,v])=>[esc(a),money(Math.abs(v)),v>=0?'Debit':'Credit'])):'<p class="muted">No local journal activity to summarise.</p>';
 }else{
  const keys=rows.length?Object.keys(rows[0]).filter(k=>k!=='id'):[];
  $('#'+id+'list').innerHTML=rows.length?tbl(keys.map(k=>k.replace(/[A-Z]/g,m=>' '+m).replace(/^./,m=>m.toUpperCase())),rows.map(r=>keys.map(k=>typeof r[k]==='number'&&['amount','cost'].includes(k)?money(r[k]):esc(r[k]??'')))):'<p class="muted">No records yet. Use the button above to add the first record.</p>';
 }
});
}
const defs={product:[['name','Product name','text'],['cat','Category','select:Poultry|Livestock|Other'],['pack','Pack size','text'],['trade','Trade price UGX','number'],['retail','Retail price UGX','number'],['stock','Opening stock','number'],['reorder','Reorder level','number']],customer:[['name','Customer name','text'],['type','Customer type','select:Farmer|Farm|Farmers group|Retailer|Distributor|Other'],['phone','Phone','text']],sale:[['customer','Customer','customer'],['product','Product','product'],['qty','Quantity','number'],['total','Total UGX','number'],['paid','Paid UGX','number'],['date','Date','date']],purchase:[['supplier','Supplier','supplier'],['product','Product','product'],['qty','Quantity received','number'],['cost','Unit cost UGX','number'],['date','Date','date']],supplier:[['name','Supplier name','text'],['phone','Phone','text'],['balance','Balance UGX','number']],expense:[['category','Category','select:Transport|Rent|Salaries|Utilities|Marketing|Other'],['description','Description','text'],['amount','Amount UGX','number'],['date','Date','date']],enquiry:[['customer','Prospect/customer','text'],['source','Source','select:Referral|WhatsApp|Social media|Walk-in|Website|Phone|Other'],['status','Status','select:Open|Converted|Closed'],['date','Date','date']],quotation:[['customer','Customer','customer'],['amount','Quotation amount UGX','number'],['status','Status','select:Pending|Accepted|Rejected'],['date','Date','date']],reward:[['customer','Customer','customer'],['gift','Gift','select:Gift hamper|Shopping voucher|Branded merchandise|Special discount|Certificate|Other'],['reason','Reason for recognition','text'],['value','Gift value UGX','number'],['status','Status','select:Approved|Issued|Delivered'],['date','Date','date']],staff:[['name','Staff name','text'],['role','Role','select:Director|Manager|Sales|Finance|Storekeeper|Marketing|Administrator'],['access','Access description','text']],...Object.fromEntries(Object.entries(extraConfig).map(([id,c])=>[id,c.fields]))};
let kind='';function modal(k,recordId){
kind=k;
if(k==='employee'){
 $('#mtitle').textContent='Add employee';
 $('#fields').innerHTML=`<label>Employee ID<input name="employeeId" type="text" placeholder="e.g. BS-EMP-001" required></label>
 <label>Full name<input name="name" type="text" required></label>
 <label>Department / role<input name="role" type="text" placeholder="e.g. Sales Officer" required></label>
 <label>Phone number<input name="phone" type="tel"></label>
 <label>Monthly basic salary (UGX)<input name="monthlySalary" type="number" min="0" step="1" required></label>
 <label>Employment status<select name="status"><option>Active</option><option>Inactive</option></select></label>
 <label>Start date<input name="startDate" type="date" value="${today}" required></label>`;
 $('#shade').classList.add('show');return;
}
if(k==='payroll'){
 const active=db.employees.filter(e=>e.status!=='Inactive');
 if(!active.length){toast('Add an active employee before preparing payroll.');return}
 $('#mtitle').textContent='Prepare monthly payroll';
 $('#fields').innerHTML=`<label>Payroll month<input name="month" type="month" value="${today.slice(0,7)}" required></label>
 <label>Employee<select name="employeeId" id="payrollEmployee" required onchange="fillEmployeeSalary(this.value)">${active.map(e=>`<option value="${esc(e.employeeId)}">${esc(e.employeeId)} · ${esc(e.name)}</option>`).join('')}</select></label>
 <label>Basic salary (UGX)<input id="payrollBasic" name="basic" type="number" min="0" step="1" required value="${Number(active[0].monthlySalary||0)}"></label>
 <label>Allowances (UGX)<input name="allowances" type="number" min="0" step="1" value="0" required></label>
 <label>Deductions (UGX)<input name="deductions" type="number" min="0" step="1" value="0" required></label>
 <p class="muted">Net salary = basic salary + allowances − deductions. Payroll is saved as Pending until payment is confirmed.</p>`;
 $('#shade').classList.add('show');return;
}
if(k==='payrollPayment'){
 const record=db.payroll.find(p=>p.id===recordId);
 if(!record){toast('Payroll record not found.');return}
 $('#mtitle').textContent='Confirm salary payment';
 $('#fields').innerHTML=`<p><b>${esc(record.employeeName)}</b> · ${esc(record.month)} · ${money(record.net)}</p>
 <label>Payment date<input name="paidDate" type="date" value="${today}" required></label>
 <label>Payment method<select name="method"><option>Bank transfer</option><option>Mobile Money</option><option>Cash</option><option>Cheque</option><option>Other</option></select></label>
 <label>Payment reference (optional)<input name="reference" type="text" placeholder="Bank / mobile money transaction reference"></label>
 <input type="hidden" name="recordId" value="${esc(recordId)}">`;
 $('#shade').classList.add('show');return;
}
if(k==='payment'){
 const due=db.sales.filter(s=>Number(s.total||0)-Number(s.paid||0)>0.0001);
 if(!due.length){toast('There are no outstanding invoices to receive payment against.');return}
 $('#mtitle').textContent='Record customer payment';
 $('#fields').innerHTML=`<label>Invoice / Customer<select name="saleRef" required>${due.map(s=>`<option value="${esc(s.ref)}">${esc(s.ref)} · ${esc(s.customer)} · Balance ${money(s.total-s.paid)}</option>`).join('')}</select></label>
 <label>Amount received (UGX)<input name="amount" type="number" min="1" step="1" required></label>
 <label>Payment date<input name="date" type="date" value="${today}" required></label>
 <label>Payment method<select name="method"><option>Cash</option><option>Bank transfer</option><option>Mobile Money</option><option>Cheque</option><option>Other</option></select></label>
 <label>Payment reference (optional)<input name="reference" type="text" placeholder="Transaction ID / receipt number"></label>
 <label>Notes (optional)<input name="note" type="text" placeholder="Additional payment details"></label>`;
 $('#shade').classList.add('show');return;
}
$('#mtitle').textContent='Add '+k+' record';$('#fields').innerHTML=defs[k].map(([n,l,t])=>{let opts=t.startsWith('select:')?t.slice(7).split('|'):t==='customer'?db.customers.map(c=>c.name):t==='product'?db.products.map(p=>p.name+' '+p.pack):t==='supplier'?db.suppliers.map(s=>s.name):t==='employee'?db.employees.map(e=>e.name):null;let inp=opts?`<select name="${n}">${opts.map(x=>`<option>${esc(x)}</option>`).join('')}</select>`:`<input name="${n}" type="${t}" ${t==='date'?`value="${today}"`:''} required>`;return `<label>${l}${inp}</label>`}).join('')+(k==='product'?'<label>Product photograph (computer or phone gallery)<input id="productImageFile" type="file" accept="image/*"><small class="muted">Choose an image from your device. It will be resized and saved with this product.</small></label>':'');$('#shade').classList.add('show')}function fillEmployeeSalary(employeeId){const e=db.employees.find(x=>x.employeeId===employeeId);if(e&&$('#payrollBasic'))$('#payrollBasic').value=Number(e.monthlySalary||0)}window.fillEmployeeSalary=fillEmployeeSalary;
function close(){$('#shade').classList.remove('show')}window.modal=modal;window.close=close;
$('#form').onsubmit=e=>{e.preventDefault();let o=Object.fromEntries(new FormData(e.target)),id=Date.now();
if(kind==='employee'){
 if(db.employees.some(e=>String(e.employeeId).toLowerCase()===String(o.employeeId).toLowerCase())){toast('That employee ID already exists.');return}
 o.monthlySalary=Number(o.monthlySalary||0);o.status=o.status||'Active';db.employees.push(o);
 close();save();toast('Employee registered.');return;
}
if(kind==='payroll'){
 const employee=db.employees.find(e=>e.employeeId===o.employeeId);
 if(!employee){toast('Employee not found. Payroll not saved.');return}
 if(db.payroll.some(p=>p.employeeId===o.employeeId&&p.month===o.month)){toast('Payroll already exists for this employee and month.');return}
 const basic=Number(o.basic||0),allowances=Number(o.allowances||0),deductions=Number(o.deductions||0),net=basic+allowances-deductions;
 if([basic,allowances,deductions,net].some(v=>!Number.isFinite(v)||v<0)||net<0){toast('Check salary, allowances and deductions. Net salary cannot be negative.');return}
 db.payroll.push({id:'PAY-'+Date.now(),month:o.month,employeeId:employee.employeeId,employeeName:employee.name,basic,allowances,deductions,net,status:'Pending',createdAt:today});
 close();save();toast('Monthly payroll prepared as Pending.');return;
}
if(kind==='payrollPayment'){
 const record=db.payroll.find(p=>p.id===o.recordId);
 if(!record||record.status==='Paid'){toast('Payroll record is missing or already paid.');return}
 record.status='Paid';record.paidDate=o.paidDate||today;record.method=o.method||'Other';record.reference=o.reference||'';
 close();save();toast('Salary payment marked as paid.');return;
}
if(kind==='accounting'){
 const amount=Number(o.amount||0);if(!Number.isFinite(amount)||amount<=0||o.debitAccount===o.creditAccount){toast('Enter a positive amount and choose different debit and credit accounts.');return}
 db.journals.push({id:'JRN-'+Date.now(),...o,amount,status:'Draft'});close();save();toast('Balanced double-entry journal saved locally as Draft.');return;
}
if(kind==='payment'){
 const sale=db.sales.find(s=>s.ref===o.saleRef);
 const amount=Number(o.amount||0),balance=sale?Number(sale.total||0)-Number(sale.paid||0):0;
 if(!sale){toast('Invoice not found. Payment was not saved.');return}
 if(!Number.isFinite(amount)||amount<=0){toast('Enter a payment amount greater than zero.');return}
 if(amount>balance+0.0001){toast('Payment exceeds the outstanding invoice balance.');return}
 sale.payments=Array.isArray(sale.payments)?sale.payments:[];
 sale.payments.push({id,date:o.date||today,amount,method:o.method||'Other',reference:o.reference||'',note:o.note||''});
 sale.paid=sale.payments.reduce((total,p)=>total+Number(p.amount||0),0);
 close();save();toast('Payment recorded and invoice balance updated.');return;
}
if(kind==='product'){['trade','retail','stock','reorder'].forEach(k=>o[k]=+o[k]);db.products.push(o)}if(kind==='customer')db.customers.push(o);if(kind==='supplier'){o.balance=+o.balance;db.suppliers.push(o)}if(kind==='sale'){let p=db.products.find(p=>p.name+' '+p.pack===o.product),qty=+o.qty;if(p&&p.stock<qty){toast('Insufficient stock. Sale not saved.');return}if(p)p.stock-=qty;o.qty=qty;o.total=+o.total;o.paid=+o.paid;o.cat=p?.cat||'Other';o.ref='INV-'+String(db.sales.length+1).padStart(3,'0');db.sales.push(o)}if(kind==='purchase'){o.qty=+o.qty;o.cost=+o.cost;o.total=o.qty*o.cost;let p=db.products.find(p=>p.name+' '+p.pack===o.product);if(p)p.stock+=o.qty;db.purchases.push(o)}if(kind==='expense'){o.amount=+o.amount;db.expenses.push(o)}if(kind==='enquiry')db.enquiries.push(o);if(kind==='quotation'){o.amount=+o.amount;db.quotes.push(o)}if(kind==='reward'){o.value=+o.value;db.gifts.push(o)}if(kind==='staff')db.staff.push(o);
 if(extraConfig[kind]){const numeric=['qty','cost','amount'];numeric.forEach(k=>{if(o[k]!==undefined)o[k]=Number(o[k]||0)});db[extraConfig[kind].key].push({id:kind.toUpperCase()+'-'+id,...o});}
 close();save();toast('Record saved')};
function backup(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));a.download='NEXUS-ERP-backup.json';a.click()}function csv(){let lines=[['Date','Reference','Customer','Product','Quantity','Total','Paid','Balance'],...db.sales.map(s=>[s.date,s.ref,s.customer,s.product,s.qty,s.total,s.paid,s.total-s.paid])];let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\n')],{type:'text/csv'}));a.download='NEXUS-sales.csv';a.click()}function reset(){if(confirm('Restore sample data and replace local records?')){db=structuredClone(initial);save();toast('Sample data restored')}}function payrollCsv(){const rows=[['Month','Employee ID','Employee','Basic salary','Allowances','Deductions','Net salary','Status','Paid date','Method','Reference'],...db.payroll.map(p=>[p.month,p.employeeId,p.employeeName,p.basic,p.allowances,p.deductions,p.net,p.status,p.paidDate||'',p.method||'',p.reference||''])];const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\\n')],{type:'text/csv'}));a.download='NEXUS-monthly-payroll.csv';a.click()}window.payrollCsv=payrollCsv;
window.backup=backup;window.csv=csv;window.reset=reset;$('#restore').onchange=async e=>{try{let x=JSON.parse(await e.target.files[0].text());if(!x.products||!x.sales)throw 0;db=x;save();toast('Backup restored')}catch{toast('Invalid backup file')}};
mountExtraModules();$('#periodFilter').addEventListener('change',renderAnalytics);$('#categoryFilter').addEventListener('change',renderAnalytics);$('#ps').addEventListener('input',render);$('#pc').addEventListener('change',render);window.addEventListener('resize',()=>{if(document.querySelector('#dashboard.page.show'))renderAnalytics()});$('#menuToggle').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));document.querySelectorAll('#nav button').forEach(b=>b.addEventListener('click',()=>$('#sidebar').classList.remove('open')));render();

/* v3.2: device image upload + universal editable record register */
(()=>{
 const form=$('#form'), previousSubmit=form.onsubmit;
 let editing=null;
 const manager=$('#recordType');
 const labels={products:'Products',customers:'Customers',sales:'Sales invoices',purchases:'Purchases',suppliers:'Suppliers',expenses:'Expenses',employees:'Employees',payroll:'Payroll',enquiries:'Enquiries',quotes:'Quotations',gifts:'Customer gifts',staff:'Staff access',journals:'Journal drafts',warehouses:'Warehouses',attendance:'Attendance',leave:'Leave records',deliveries:'Deliveries',returns:'Returns',support:'Support tickets',assets:'Fixed assets',approvals:'Approvals',documents:'Documents',notifications:'Notifications',bankAccounts:'Bank accounts',bankTransactions:'Bank transactions',supplierBills:'Supplier bills'};
 const title=s=>String(s||'').replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase());
 const keys=()=>Object.keys(db).filter(k=>Array.isArray(db[k])&&db[k].length>=0&&k!=='payments');
 function init(){if(!manager)return;manager.innerHTML=keys().map(k=>`<option value="${esc(k)}">${esc(labels[k]||title(k))}</option>`).join('');renderList()}
 function rowId(r,i){return r.id??r.ref??r.employeeId??r.name??String(i)}
 function renderList(){if(!manager)return;let key=manager.value,arr=db[key]||[],q=($('#recordSearch')?.value||'').toLowerCase();let shown=arr.map((r,i)=>({r,i})).filter(x=>JSON.stringify(x.r).toLowerCase().includes(q));$('#recordManagerList').innerHTML=shown.length?`<div class="tablewrap"><table><thead><tr><th>Record</th><th>Summary</th><th>Actions</th></tr></thead><tbody>${shown.map(({r,i})=>{let name=r.name||r.employeeName||r.customer||r.ref||r.id||`Record ${i+1}`;let summary=Object.entries(r).filter(([k])=>!['id','name','employeeName','customer','ref'].includes(k)).slice(0,3).map(([k,v])=>`${title(k)}: ${typeof v==='object'?JSON.stringify(v):v}`).join(' · ');return `<tr><td><b>${esc(name)}</b><small>${esc(rowId(r,i))}</small></td><td>${esc(summary.slice(0,180))}</td><td><button onclick="editAnyRecord('${esc(key)}',${i})">Edit</button> <button class="red" onclick="deleteAnyRecord('${esc(key)}',${i})">Delete</button></td></tr>`}).join('')}</tbody></table></div>`:'<p class="muted">No records in this register yet.</p>'}
 window.renderRecordManager=renderList;

 window.addCustomRecord=()=>{
   const key=manager?.value;
   if(!key||!Array.isArray(db[key])){toast('Choose a record type first.');return}
   editing=null;kind='__custom_add';
   $('#mtitle').textContent='Add '+(labels[key]||title(key))+' record';
   $('#fields').innerHTML=`<label>Record details (JSON)<textarea name="recordJson" rows="12" required spellcheck="false">{\n  \"name\": \"\",\n  \"notes\": \"\"\n}</textarea></label><p class="muted">Add the fields this record needs. Use valid JSON: text in double quotes, numbers without quotes. Existing records can be edited later in this manager.</p>`;
   $('#shade').classList.add('show');
 };
 window.editAnyRecord=(key,index)=>{let record=db[key]?.[index];if(!record)return;editing={key,index,original:structuredClone(record)};kind='__edit';$('#mtitle').textContent='Edit '+(labels[key]||title(key))+' record';$('#fields').innerHTML=Object.entries(record).map(([k,v])=>{let type=typeof v==='number'?'number':typeof v==='boolean'?'checkbox':'text';let val=typeof v==='object'&&v!==null?JSON.stringify(v):String(v??'');if(type==='checkbox')return `<label>${esc(title(k))}<input name="${esc(k)}" type="checkbox" ${v?'checked':''}></label>`;if(type==='number')return `<label>${esc(title(k))}<input name="${esc(k)}" type="number" step="any" value="${esc(val)}"></label>`;return `<label>${esc(title(k))}<input name="${esc(k)}" type="text" value="${esc(val)}"></label>`}).join('')+(key==='products'?'<label>Replace product photograph<input id="editProductImage" type="file" accept="image/*"></label>':'')+'<p class="muted">Fields retain their original data types. Structured values are edited as JSON text.</p>';$('#shade').classList.add('show')};
 window.deleteAnyRecord=(key,index)=>{if(!confirm('Delete this record? This cannot be undone. Download a backup first if unsure.'))return;db[key].splice(index,1);save();renderList();toast('Record deleted.')};
 function readImage(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>{const img=new Image();img.onerror=reject;img.onload=()=>{const max=900,scale=Math.min(1,max/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',.82))};img.src=reader.result};reader.readAsDataURL(file)})}
 const oldHandler=previousSubmit;
 form.onsubmit=async e=>{
  if(kind==='__custom_add'){
    e.preventDefault();
    const key=manager?.value;
    try{
      const record=JSON.parse(new FormData(form).get('recordJson')||'{}');
      if(!record||typeof record!=='object'||Array.isArray(record)){toast('A record must be a JSON object.');return}
      if(!Object.keys(record).length){toast('Enter at least one field.');return}
      if(record.id===undefined)record.id='REC-'+Date.now();
      db[key].push(record);
      close();save();renderList();toast('Record added successfully.');return;
    }catch(err){toast('Invalid JSON. Check commas, quotes and brackets.');return}
  }
  if(editing){e.preventDefault();const data=new FormData(form),next={...editing.original};for(const [k,v] of data.entries()){if(k==='')continue;const old=editing.original[k];if(typeof old==='number')next[k]=Number(v||0);else if(typeof old==='boolean')next[k]=v==='on';else if(old&&typeof old==='object'){try{next[k]=JSON.parse(v)}catch{toast(`Invalid JSON in ${title(k)}.`);return}}else next[k]=v}for(const [k,v] of Object.entries(editing.original)){if(typeof v==='boolean')next[k]=form.elements[k]?.checked||false}if(editing.key==='products'&&$('#editProductImage')?.files?.[0]){try{next.image=await readImage($('#editProductImage').files[0])}catch{toast('Could not read that image.');return}}db[editing.key][editing.index]=next;editing=null;close();save();renderList();toast('Record updated.');return}
  if(kind==='product'&&$('#productImageFile')?.files?.[0]){e.preventDefault();try{window.pendingProductImage=await readImage($('#productImageFile').files[0]);oldHandler(e);window.pendingProductImage=null}catch{toast('Could not read that image.')}return}
  oldHandler(e);
 };
 const oldSave=save; // product image is attached immediately before the original save handler below
 const originalSubmitSource=form.onsubmit;
 // Inject image value into the normal product form by adding a hidden field before the original handler reads FormData.
 const originalHandler=oldHandler;
 form.addEventListener('submit',()=>{},true);
 // Patch FormData globally only for the immediate product submit, keeping the original save workflow intact.
 const NativeFormData=window.FormData;
 window.FormData=function(target){const fd=new NativeFormData(target);if(target===form&&kind==='product'&&window.pendingProductImage)fd.set('image',window.pendingProductImage);return fd};
 window.FormData.prototype=NativeFormData.prototype;
 init();
})();
