const express = require('express')
const cors = require('cors')
const fs = require('fs')
const path = require('path')
const bodyParser = require('body-parser')
const shortid = require('shortid')

const app = express()
app.use(cors())
app.use(bodyParser.json())

const DATA_FILE = path.join(__dirname, 'data.json')

function readData(){
  try{
    const raw = fs.readFileSync(DATA_FILE,'utf8')
    return JSON.parse(raw || '{}')
  }catch(e){
    return { orders: [], customers: [] }
  }
}

function writeData(d){
  fs.writeFileSync(DATA_FILE, JSON.stringify(d, null, 2), 'utf8')
}

app.get('/', (req,res)=> res.send({status:'ok', info:'Rhema Jaya backend'}))

app.get('/orders', (req,res)=>{
  const d = readData()
  res.json({ orders: d.orders || [] })
})

app.post('/orders', (req,res)=>{
  const d = readData()
  const order = req.body
  order._id = shortid.generate()
  order.date = order.date || new Date().toISOString().slice(0,10)
  d.orders = d.orders || []
  d.orders.unshift(order)
  writeData(d)
  res.json({ ok:true, order })
})

app.get('/customers', (req,res)=>{
  const d = readData()
  res.json({ customers: d.customers || [] })
})

app.post('/customers', (req,res)=>{
  const d = readData()
  const c = req.body
  c._id = shortid.generate()
  d.customers = d.customers || []
  d.customers.push(c)
  writeData(d)
  res.json({ ok:true, customer: c })
})

// Simple invoice HTML endpoint
app.get('/invoice/:id', (req,res)=>{
  const d = readData()
  const id = req.params.id
  const order = (d.orders||[]).find(o => o._id === id || o.id === id)
  if(!order) return res.status(404).send('<h2>Invoice not found</h2>')
  // build simple HTML
  let itemsHtml = ''
  const items = order.items || []
  let total = 0
  items.forEach(it => {
    const subtotal = (it.qty||1) * (it.price||0)
    total += subtotal
    itemsHtml += `<tr><td style="padding:8px">${it.name}</td><td style="padding:8px">${it.qty}</td><td style="padding:8px">Rp ${subtotal.toLocaleString('id-ID')}</td></tr>`
  })
  const html = `
  <html><head><meta charset="utf-8"><title>Invoice ${order.id || order._id}</title>
  <style>
    body{font-family:Arial; padding:28px; color:#0b1220}
    .header{display:flex; justify-content:space-between; align-items:center}
    table{width:100%; border-collapse:collapse; margin-top:12px}
    th{background:#f3f4f6; padding:8px; text-align:left}
    @media print{ body{margin:0} }
  </style>
  </head><body>
  <div class="header"><div><h2>Rhema Jaya</h2><div>Digital Printing</div></div><div><strong>Invoice</strong><div>${order.date}</div></div></div>
  <hr/>
  <div><strong>Customer:</strong> ${order.customer}</div>
  <table><thead><tr><th>Item</th><th>Qty</th><th>Subtotal</th></tr></thead><tbody>
  ${itemsHtml}
  </tbody></table>
  <div style="margin-top:12px; text-align:right"><strong>Total: Rp ${total.toLocaleString('id-ID')}</strong></div>
  <script>window.print()</script>
  </body></html>
  `
  res.send(html)
})

const PORT = process.env.PORT || 3000
app.listen(PORT, ()=> console.log('Server started on', PORT))
