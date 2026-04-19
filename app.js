/* ════════════════════════════════════
   MECAFORGE 3D — app.js v4
   Full ecommerce + admin panel
════════════════════════════════════ */

// ══ CONFIG ══════════════════════════
const CFG = {
  WA:      "51949995401",
  EMPRESA: "MecaForge 3D",
  TECNICO: "Mardik Moreno Huerta",
  CIUDAD:  "Pachacútec, Ventanilla – Lima",
  SHEETS:  "https://script.google.com/macros/s/AKfycbwKsPlKh-Lu5zeu1wg7EMx7EvEpgQRov7r57-mBdBzwSGWFuF0V_969hYxl2DP9apSD1Q/exec",
  ADMIN_PASS: "FORGE2026",
  ADMIN_PASS2: "FORGE2026",  // misma contraseña para los 2 admins por ahora
};

// ══ COSTOS (internos, no visibles al cliente) ══
const COSTO = {
  filamento_g: 50/1000,
  electr_h:    0.59*0.35,
  deprec_h:    2600/(5*365*2.5),
  mano_obra:   2.00,
  pintura:     80/50,
};
const MARGEN = { base: 0.30, pintado: 0.80 };

// ══ ESTADO ══════════════════════════
let productos = [];    // catálogo cargado
let carrito   = [];    // items en carrito
let filtros   = { cat:'todos', price:'todos', color:'todos', sort:'default', search:'' };
let adminLoggedIn = false;
let editingProductId = null;
let currentModalProduct = null;

// ══ STORAGE (localStorage para productos y carrito) ══
const STORAGE_KEY = 'mecaforge_productos';
const CART_KEY    = 'mecaforge_carrito';

function saveProductos() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(productos)); } catch(e){}
}
function loadProductos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) productos = JSON.parse(raw);
  } catch(e){ productos = []; }
  if (!productos.length) productos = getDefaultProducts();
  saveProductos();
}
function saveCarrito() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(carrito)); } catch(e){}
}
function loadCarrito() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (raw) carrito = JSON.parse(raw);
  } catch(e){ carrito = []; }
}

// ══ PRODUCTOS DE EJEMPLO (para demo inicial) ══
function getDefaultProducts() {
  return [
    { id:'p1', nombre:'Llavero Dragón', cat:'llavero', desc:'Llavero 3D con diseño de dragón. Perfecto para llaves o mochila.', colores:['Blanco','Negro','Verde claro'], precio:7.00, pintado:false, stock:-1, activo:true, nuevo:true, img:'', emoji:'🐉', tab:'tienda', gramos:10, horas:0.8 },
    { id:'p2', nombre:'Figura Pikachu', cat:'figura', desc:'Figura de Pikachu impresa en PLA con detalles finos. Aproximadamente 8cm de alto.', colores:['Blanco','Verde claro'], precio:12.00, pintado:false, stock:-1, activo:true, nuevo:true, img:'', emoji:'⚡', tab:'tienda', gramos:50, horas:3 },
    { id:'p3', nombre:'Figura Astronauta Pintada', cat:'figura', desc:'Astronauta en pose flotando, pintada a mano con colores vibrantes. Pieza artística única.', colores:['Pintado'], precio:22.00, pintado:true, stock:3, activo:true, nuevo:false, img:'', emoji:'🧑‍🚀', tab:'tienda', gramos:80, horas:5 },
    { id:'p4', nombre:'Llavero Corazón', cat:'llavero', desc:'Llavero en forma de corazón, ideal para regalar. Tamaño compacto.', colores:['Blanco','Negro','Verde claro'], precio:5.00, pintado:false, stock:-1, activo:true, nuevo:false, img:'', emoji:'❤️', tab:'tienda', gramos:8, horas:0.6 },
    { id:'p5', nombre:'Figura Mandalorian', cat:'figura', desc:'El Mandaloriano con baby Yoda. Figura detallada de 10cm. Disponible pintada a pedido.', colores:['Negro','Blanco'], precio:18.00, pintado:false, stock:-1, activo:true, nuevo:true, img:'', emoji:'🪖', tab:'tienda', gramos:90, horas:6 },
    { id:'p6', nombre:'Llavero Pokéball Pintada', cat:'llavero', desc:'Pokéball clásica pintada a mano con pintura roja y blanca. Detalle negro incluido.', colores:['Pintado'], precio:10.00, pintado:true, stock:5, activo:true, nuevo:false, img:'', emoji:'🔴', tab:'tienda', gramos:12, horas:1 },
  ];
}

// ══ NAV / TABS ══════════════════════
function goTab(tab) {
  document.querySelectorAll('.tab').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nl').forEach(l => {
    l.classList.remove('active');
    if (l.dataset.tab === tab) l.classList.add('active');
  });
  document.getElementById(tab)?.classList.add('active');
  window.scrollTo({ top:0, behavior:'smooth' });
  document.getElementById('navLinks')?.classList.remove('open');
  if (tab === 'tienda') renderStore();
  if (tab === 'carrito') renderCart();
  if (tab === 'inicio')  renderFeatured();
}
document.querySelectorAll('.nl').forEach(l =>
  l.addEventListener('click', e => { e.preventDefault(); goTab(l.dataset.tab); })
);
document.querySelector('.nav-logo')?.addEventListener('click', () => goTab('inicio'));
document.getElementById('hamburger')?.addEventListener('click', () =>
  document.getElementById('navLinks')?.classList.toggle('open')
);
function scrollId(id) {
  setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior:'smooth', block:'start' }), 80);
}

// ══ SEARCH ══════════════════════════
function toggleSearch() {
  const bar = document.getElementById('searchBar');
  const isOpen = bar.style.display !== 'none';
  bar.style.display = isOpen ? 'none' : 'block';
  if (!isOpen) document.getElementById('searchInput').focus();
}
function buscarProductos() {
  filtros.search = document.getElementById('searchInput').value.toLowerCase();
  goTab('tienda');
}

// ══ STATS COUNTER ═══════════════════
function animStats() {
  document.querySelectorAll('.sn').forEach(el => {
    const t = parseInt(el.dataset.t); let c = 0;
    const tm = setInterval(() => {
      c = Math.min(c + t/40, t);
      el.textContent = Math.round(c);
      if (c >= t) clearInterval(tm);
    }, 28);
  });
}
const ob = new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) { animStats(); ob.disconnect(); }});
}, { threshold:.4 });
const sb = document.querySelector('.stats-bar');
if (sb) ob.observe(sb);

// ══ RENDER FEATURED (inicio) ════════
function renderFeatured() {
  const grid = document.getElementById('featuredGrid');
  if (!grid) return;
  const featured = productos.filter(p => p.activo && p.tab === 'tienda').slice(0,4);
  grid.innerHTML = featured.length
    ? featured.map(p => prodCard(p, true)).join('')
    : '<p style="color:var(--tx3);grid-column:1/-1;text-align:center;padding:32px">Cargando productos...</p>';
}

// ══ RENDER STORE ════════════════════
function renderStore() {
  let filtered = productos.filter(p => p.activo && p.tab === 'tienda');

  // search
  if (filtros.search) {
    filtered = filtered.filter(p =>
      p.nombre.toLowerCase().includes(filtros.search) ||
      p.desc.toLowerCase().includes(filtros.search) ||
      p.cat.toLowerCase().includes(filtros.search)
    );
  }
  // cat
  if (filtros.cat !== 'todos') {
    if (filtros.cat === 'pintado') filtered = filtered.filter(p => p.pintado);
    else filtered = filtered.filter(p => p.cat === filtros.cat);
  }
  // color
  if (filtros.color !== 'todos') {
    filtered = filtered.filter(p => p.colores.includes(filtros.color));
  }
  // price
  if (filtros.price !== 'todos') {
    const [mn,mx] = filtros.price === '50+' ? [50,99999] : filtros.price.split('-').map(Number);
    filtered = filtered.filter(p => p.precio >= mn && p.precio <= mx);
  }
  // sort
  if (filtros.sort === 'price-asc') filtered.sort((a,b) => a.precio - b.precio);
  else if (filtros.sort === 'price-desc') filtered.sort((a,b) => b.precio - a.precio);
  else if (filtros.sort === 'name') filtered.sort((a,b) => a.nombre.localeCompare(b.nombre));

  const grid = document.getElementById('storeGrid');
  const empty = document.getElementById('emptyState');
  const info  = document.getElementById('resultsInfo');
  if (!grid) return;

  if (!filtered.length) {
    grid.innerHTML = '';
    empty.style.display = 'block';
    info.textContent = '0 productos';
  } else {
    empty.style.display = 'none';
    info.textContent = `${filtered.length} producto${filtered.length!==1?'s':''}`;
    grid.innerHTML = filtered.map(p => prodCard(p, false)).join('');
  }
}

// ══ PRODUCT CARD HTML ════════════════
function prodCard(p, small) {
  const stockOk = p.stock === -1 || p.stock > 0;
  const imgStyle = p.img
    ? `background-image:url('${p.img}')`
    : `display:flex;align-items:center;justify-content:center;font-size:${small?'36':'44'}px;color:var(--tx3)`;
  const imgContent = p.img ? '' : p.emoji || '◈';
  const badge = p.stock === 0
    ? `<span class="pc-badge out">Agotado</span>`
    : p.pintado
      ? `<span class="pc-badge painted">Pintado</span>`
      : p.nuevo ? `<span class="pc-badge new">Nuevo</span>` : '';

  return `<div class="prod-card" onclick="openProduct('${p.id}')">
    <div class="pc-img">
      <div class="pc-img-inner" style="${imgStyle}">${imgContent}</div>
      ${badge}
    </div>
    <div class="pc-body">
      <div class="pc-cat">${p.cat}</div>
      <div class="pc-name">${p.nombre}</div>
      <div class="pc-color">
        ${p.colores.slice(0,3).map(c => `<span class="pc-dot" style="background:${colorHex(c)}"></span>`).join('')}
        <span style="font-size:11px;color:var(--tx3)">${p.colores.join(', ')}</span>
      </div>
      <div class="pc-footer">
        <span class="pc-price">S/ ${p.precio.toFixed(2)}</span>
        <button class="pc-add" onclick="event.stopPropagation();addToCartDirect('${p.id}')" ${!stockOk?'disabled':''} title="Agregar al carrito">+</button>
      </div>
    </div>
  </div>`;
}

function colorHex(c) {
  const map = { 'Blanco':'#F0EFE8','Negro':'#1A1A1A','Verde claro':'#7BC67E','Pintado':'#FF6B00' };
  return map[c] || '#888';
}

// ══ FILTERS ═════════════════════════
function setFilter(type, val, btn) {
  filtros[type] = val;
  const groupId = type==='cat'?'catFilter':type==='price'?'priceFilter':'colorFilter';
  document.querySelectorAll(`#${groupId} .fb`).forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderStore();
}
function setSort(val) { filtros.sort = val; renderStore(); }
function resetFilters() {
  filtros = { cat:'todos', price:'todos', color:'todos', sort:'default', search:'' };
  document.querySelectorAll('.fb').forEach(b => {
    if (b.dataset.cat==='todos'||b.dataset.price==='todos'||b.dataset.color==='todos') b.classList.add('active');
    else b.classList.remove('active');
  });
  renderStore();
}

// ══ PRODUCT MODAL ═══════════════════
function openProduct(id) {
  const p = productos.find(x => x.id === id);
  if (!p) return;
  currentModalProduct = { ...p, selectedColor: p.colores[0], qty: 1 };
  renderProductModal(p);
  document.getElementById('productModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function renderProductModal(p) {
  const stockOk = p.stock === -1 || p.stock > 0;
  const stockTxt = p.stock > 0 ? `${p.stock} disponibles` : p.stock === -1 ? 'Bajo pedido' : 'Agotado';
  const imgHtml = p.img
    ? `<div class="pm-img" style="background-image:url('${p.img}')"></div>`
    : `<div class="pm-img-placeholder"><span style="font-size:90px">${p.emoji||'◈'}</span></div>`;

  document.getElementById('modalContent').innerHTML = `
    <div class="pm-layout">
      ${imgHtml}
      <div class="pm-info">
        <div class="pm-cat">${p.cat} ${p.pintado?'· pintado':''}</div>
        <div class="pm-name">${p.nombre}</div>
        <div class="pm-price">S/ ${p.precio.toFixed(2)}</div>
        <div class="pm-desc">${p.desc}</div>
        <div class="pm-specs">
          <div class="pm-spec-row"><span>Material</span><span>PLA</span></div>
          <div class="pm-spec-row"><span>Impresora</span><span>Bambu Lab P1S</span></div>
          <div class="pm-spec-row"><span>Tiempo imp.</span><span>${p.horas}h aprox.</span></div>
          <div class="pm-spec-row"><span>Filamento</span><span>${p.gramos}g aprox.</span></div>
          <div class="pm-spec-row"><span>Stock</span><span>${stockTxt}</span></div>
          <div class="pm-spec-row"><span>Adelanto</span><span>50% al confirmar</span></div>
        </div>
        <div class="pm-options">
          <div class="pm-opt-lbl">Color</div>
          <div class="pm-color-opts">
            ${p.colores.map((c,i) => `<button class="pm-cbtn ${i===0?'active':''}" style="--dot:${colorHex(c)}" onclick="selectModalColor(this,'${c}')">${c}</button>`).join('')}
          </div>
        </div>
        <div class="pm-options">
          <div class="pm-opt-lbl">Cantidad</div>
          <div class="pm-qty-row">
            <div class="pm-qty">
              <button onclick="changeModalQty(-1)">−</button>
              <span id="modalQty">1</span>
              <button onclick="changeModalQty(1)">+</button>
            </div>
          </div>
        </div>
        <button class="pm-add-btn" onclick="addToCartFromModal()" ${!stockOk?'disabled':''}>
          <svg width="18" height="18" fill="none" stroke="white" stroke-width="2" viewBox="0 0 24 24"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          ${stockOk?'Agregar al carrito':'Agotado'}
        </button>
        ${!stockOk?`<p class="pm-stock-warn">Este producto está temporalmente agotado.</p>`:''}
      </div>
    </div>`;
}
function selectModalColor(btn, color) {
  document.querySelectorAll('.pm-cbtn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  if (currentModalProduct) currentModalProduct.selectedColor = color;
}
function changeModalQty(d) {
  if (!currentModalProduct) return;
  const max = currentModalProduct.stock === -1 ? 99 : currentModalProduct.stock;
  currentModalProduct.qty = Math.max(1, Math.min(currentModalProduct.qty + d, max));
  document.getElementById('modalQty').textContent = currentModalProduct.qty;
}
function addToCartFromModal() {
  if (!currentModalProduct) return;
  addToCart(currentModalProduct.id, currentModalProduct.selectedColor, currentModalProduct.qty);
  closeProductModal();
}
function addToCartDirect(id) {
  const p = productos.find(x => x.id === id);
  if (!p) return;
  addToCart(id, p.colores[0], 1);
}
function closeProductModal() {
  document.getElementById('productModal').classList.remove('open');
  document.body.style.overflow = '';
  currentModalProduct = null;
}
function closeModal(e) {
  if (e.target === document.getElementById('productModal')) closeProductModal();
}

// ══ CARRITO ═════════════════════════
function addToCart(id, color, qty) {
  const p = productos.find(x => x.id === id);
  if (!p) return;
  const key = `${id}_${color}`;
  const existing = carrito.find(i => i.key === key);
  if (existing) {
    existing.qty += qty;
  } else {
    carrito.push({ key, id, nombre:p.nombre, precio:p.precio, color, qty, emoji:p.emoji, img:p.img, pintado:p.pintado });
  }
  saveCarrito();
  updateCartBadge();
  showToast(`✓ ${p.nombre} agregado al carrito`, 'success');
}

function removeFromCart(key) {
  carrito = carrito.filter(i => i.key !== key);
  saveCarrito();
  updateCartBadge();
  renderCart();
}
function changeCartQty(key, d) {
  const item = carrito.find(i => i.key === key);
  if (!item) return;
  item.qty = Math.max(1, item.qty + d);
  saveCarrito();
  updateCartBadge();
  renderCart();
}
function updateCartBadge() {
  const total = carrito.reduce((s,i) => s+i.qty, 0);
  const badge = document.getElementById('cartBadge');
  if (badge) { badge.textContent = total; badge.style.display = total>0?'flex':'none'; }
}

function renderCart() {
  const listEl = document.getElementById('cartItemsList');
  const sumEl  = document.getElementById('cartSummary');
  if (!listEl || !sumEl) return;

  if (!carrito.length) {
    listEl.innerHTML = `<div class="cart-empty-msg">
      <h3>Tu carrito está vacío</h3>
      <p>Agrega productos de nuestra tienda.</p>
      <button class="btn-primary" style="margin-top:20px" onclick="goTab('tienda')">Ver tienda</button>
    </div>`;
    sumEl.innerHTML = '';
    return;
  }

  listEl.innerHTML = carrito.map(item => {
    const imgStyle = item.img
      ? `background-image:url('${item.img}');background-size:cover;background-position:center`
      : '';
    const imgContent = item.img ? '' : item.emoji || '◈';
    return `<div class="cart-item">
      <div class="ci-img" style="${imgStyle}">${imgContent}</div>
      <div class="ci-info">
        <div class="ci-name">${item.nombre}</div>
        <div class="ci-meta">Color: ${item.color}${item.pintado?' · Pintado':''}</div>
        <div class="ci-qty">
          <button onclick="changeCartQty('${item.key}',-1)">−</button>
          <span>${item.qty}</span>
          <button onclick="changeCartQty('${item.key}',1)">+</button>
        </div>
      </div>
      <div class="ci-right">
        <span class="ci-price">S/ ${(item.precio*item.qty).toFixed(2)}</span>
        <button class="ci-remove" onclick="removeFromCart('${item.key}')" title="Eliminar">✕</button>
      </div>
    </div>`;
  }).join('');

  const subtotal = carrito.reduce((s,i) => s+i.precio*i.qty, 0);
  const adelanto = subtotal * 0.5;
  sumEl.innerHTML = `
    <div class="cs-title">Resumen del pedido</div>
    ${carrito.map(i=>`<div class="cs-row"><span>${i.nombre} ×${i.qty}</span><span class="v">S/ ${(i.precio*i.qty).toFixed(2)}</span></div>`).join('')}
    <hr class="cs-divider">
    <div class="cs-total"><span>TOTAL</span><span class="v">S/ ${subtotal.toFixed(2)}</span></div>
    <div class="cs-adelanto"><span>Adelanto (50%)</span><span class="v">S/ ${adelanto.toFixed(2)}</span></div>
    <button class="checkout-btn" onclick="openCheckout()">Proceder al pedido →</button>
    <p class="cs-note">El pedido se confirma con el 50% de adelanto vía Yape / Plin / transferencia.</p>`;
}

// ══ CHECKOUT ════════════════════════
function openCheckout() {
  if (!carrito.length) return;
  const subtotal = carrito.reduce((s,i) => s+i.precio*i.qty, 0);
  const adelanto = subtotal*0.5;

  document.getElementById('checkoutContent').innerHTML = `
    <div class="co-body">
      <div class="co-title">Finalizar pedido</div>
      <div class="co-sub">Revisa tu pedido y completa tus datos.</div>
      <div class="co-order-summary">
        ${carrito.map(i=>`<div class="cos-item"><span>${i.nombre} ×${i.qty} (${i.color})</span><span>S/ ${(i.precio*i.qty).toFixed(2)}</span></div>`).join('')}
        <div class="cos-total"><span>TOTAL</span><span>S/ ${subtotal.toFixed(2)}</span></div>
      </div>
      <div class="co-form">
        <div class="cf"><label>Tu nombre *</label><input type="text" id="coNombre" placeholder="¿Cómo te llamamos?"></div>
        <div class="cf"><label>Residencia / Distrito *</label><input type="text" id="coResidencia" placeholder="ej: Ventanilla, Callao, Miraflores..."></div>
        <div class="cf"><label>Edad</label><input type="number" id="coEdad" placeholder="ej: 25" min="5" max="99"></div>
        <div class="cf"><label>Método de pago preferido</label>
          <select id="coPago">
            <option value="Yape">Yape</option>
            <option value="Plin">Plin</option>
            <option value="Transferencia">Transferencia bancaria</option>
            <option value="Efectivo">Efectivo (recojo en tienda)</option>
          </select>
        </div>
        <div class="cf"><label>Notas adicionales (opcional)</label>
          <input type="text" id="coNotas" placeholder="Ej: color especial, tamaño diferente...">
        </div>
        <div style="background:rgba(255,107,0,.07);border:1px solid rgba(255,107,0,.22);padding:12px;border-radius:8px;font-size:13px;color:var(--tx2)">
          <strong style="color:var(--or)">⚠ Adelanto: S/ ${adelanto.toFixed(2)}</strong><br>
          Se requiere el 50% para iniciar la impresión. Si hay notas con cambios de tamaño o modificaciones, el precio puede variar — se coordinará antes de confirmar.
        </div>
        <button class="wa-send-btn" onclick="enviarPedido()">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
          Enviar pedido por WhatsApp
        </button>
      </div>
    </div>`;
  document.getElementById('checkoutModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeCheckout() {
  document.getElementById('checkoutModal').classList.remove('open');
  document.body.style.overflow = '';
}
function closeCheckoutEvent(e) {
  if (e.target === document.getElementById('checkoutModal')) closeCheckout();
}

function enviarPedido() {
  const nombre = document.getElementById('coNombre')?.value.trim();
  const resid  = document.getElementById('coResidencia')?.value.trim();
  const edad   = document.getElementById('coEdad')?.value || '';
  const pago   = document.getElementById('coPago')?.value || 'Yape';
  const notas  = document.getElementById('coNotas')?.value.trim() || '';
  if (!nombre || !resid) { showToast('Por favor completa tu nombre y residencia', 'error'); return; }

  const proNum  = 'PRO-' + Math.floor(100000 + Math.random()*900000);
  const fecha   = new Date().toLocaleDateString('es-PE');
  const subtotal = carrito.reduce((s,i)=>s+i.precio*i.qty,0);
  const adelanto = subtotal*0.5;

  // Guardar en Sheets
  guardarEnSheets({
    proforma: proNum, fecha, cliente: nombre, residencia: resid,
    edad, pago, notas,
    items: carrito.map(i=>`${i.nombre}×${i.qty}(${i.color})`).join('|'),
    total: subtotal.toFixed(2), adelanto: adelanto.toFixed(2),
    tipo: 'tienda_online'
  });

  // WhatsApp
  let m = `¡Hola! 👋 Soy *${nombre}* de *${resid}*`;
  if (edad) m += `, ${edad} años`;
  m += `.\n\n`;
  m += `🛍️ *PEDIDO — ${CFG.EMPRESA}*\n`;
  m += `📌 *Proforma N°: ${proNum}*\n`;
  m += `📅 Fecha: ${fecha}\n`;
  m += `─────────────────────\n`;
  carrito.forEach(i => {
    m += `▸ *${i.nombre}* (${i.color}${i.pintado?' - Pintado':''}) × ${i.qty}\n`;
    m += `  S/ ${(i.precio*i.qty).toFixed(2)}\n`;
  });
  m += `─────────────────────\n`;
  m += `💵 *TOTAL: S/ ${subtotal.toFixed(2)}*\n`;
  m += `📌 *Adelanto (50%): S/ ${adelanto.toFixed(2)}*\n`;
  m += `💳 Pago preferido: ${pago}\n`;
  if (notas) m += `📝 *Notas:* ${notas}\n`;
  m += `─────────────────────\n`;
  m += `Quedo a la espera de su confirmación para coordinar el adelanto. ¡Gracias! 🙏`;

  window.open(`https://wa.me/${CFG.WA}?text=${encodeURIComponent(m)}`, '_blank');
  closeCheckout();
  carrito = [];
  saveCarrito();
  updateCartBadge();
  showToast('¡Pedido enviado por WhatsApp! ✓', 'success');
  goTab('inicio');
}

// ══ ESPECIALES ══════════════════════
function enviarEspecial() {
  const nom  = document.getElementById('espNom')?.value.trim();
  const tipo = document.getElementById('espTipo')?.value;
  const desc = document.getElementById('espDesc')?.value.trim();
  const dist = document.getElementById('espDist')?.value.trim();
  if (!nom||!desc) { showToast('Completa tu nombre y la descripción', 'error'); return; }
  let m = `¡Hola! 👋 Soy *${nom}*`;
  if (dist) m += ` de ${dist}`;
  m += `.\n\n📌 *PEDIDO ESPECIAL — ${tipo}*\n📝 ${desc}\n\n¡Gracias!`;
  window.open(`https://wa.me/${CFG.WA}?text=${encodeURIComponent(m)}`, '_blank');
}

// ══ GOOGLE SHEETS ═══════════════════
async function guardarEnSheets(datos) {
  try {
    await fetch(CFG.SHEETS, {
      method:'POST', mode:'no-cors',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify(datos)
    });
  } catch(e) { console.log('Sheets:', e.message); }
}

// ══ ADMIN ════════════════════════════
let adminClickCount = 0;
function tryAdmin() {
  adminClickCount++;
  if (adminClickCount >= 1) {
    adminClickCount = 0;
    const pass = prompt('🔐 Código de acceso administrador:');
    if (pass === CFG.ADMIN_PASS || pass === CFG.ADMIN_PASS2) {
      adminLoggedIn = true;
      openAdmin();
    } else if (pass !== null) {
      showToast('Código incorrecto', 'error');
    }
  }
}

function openAdmin() {
  renderAdminPanel();
  document.getElementById('adminModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeAdmin() {
  document.getElementById('adminModal').classList.remove('open');
  document.body.style.overflow = '';
  editingProductId = null;
}
function closeAdminEvent(e) {
  if (e.target === document.getElementById('adminModal')) closeAdmin();
}

function renderAdminPanel() {
  const totalProds = productos.length;
  const activeProds = productos.filter(p=>p.activo).length;
  const cartTotal = carrito.reduce((s,i)=>s+i.precio*i.qty,0);

  document.getElementById('adminContent').innerHTML = `
    <div class="admin-panel">
      <div class="ap-header">
        <h2>⬡ Panel Admin <span class="admin-badge">MODO EDITOR</span></h2>
        <button class="btn-ghost btn-sm" onclick="closeAdmin()">Salir</button>
      </div>
      <div class="admin-stats">
        <div class="as-card"><span class="as-num">${totalProds}</span><span class="as-lbl">Productos totales</span></div>
        <div class="as-card"><span class="as-num">${activeProds}</span><span class="as-lbl">Activos</span></div>
        <div class="as-card"><span class="as-num">S/${cartTotal.toFixed(0)}</span><span class="as-lbl">En carritos ahora</span></div>
      </div>
      <div class="ap-tabs">
        <button class="at active" onclick="switchAdminTab('add',this)">+ Añadir producto</button>
        <button class="at" onclick="switchAdminTab('list',this)">📦 Mis productos</button>
        <button class="at" onclick="switchAdminTab('settings',this)">⚙ Ajustes</button>
      </div>
      <div id="adminTabContent"></div>
    </div>`;
  switchAdminTab('add', document.querySelector('.at.active'));
}

function switchAdminTab(tab, btn) {
  document.querySelectorAll('.at').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  const el = document.getElementById('adminTabContent');
  if (tab === 'add') el.innerHTML = renderAddForm();
  else if (tab === 'list') el.innerHTML = renderProductList();
  else if (tab === 'settings') el.innerHTML = renderSettings();
}

function renderAddForm(editId=null) {
  const p = editId ? productos.find(x=>x.id===editId) : null;
  editingProductId = editId;
  const v = (field, def='') => p ? p[field] : def;
  return `
    <div class="prod-form">
      <div class="pf pf-full">
        <label>Imagen del producto</label>
        <div class="img-upload-area" id="imgUploadArea" onclick="triggerImgUpload()">
          <input type="file" id="imgFileInput" accept="image/*" onchange="handleImgUpload(event)" style="display:none">
          <div id="imgPreviewContainer">
            ${p && p.img
              ? `<div class="img-preview" id="imgPreview" style="display:block;background-image:url('${p.img}')"></div>`
              : `<div class="iua-icon">📷</div><div class="iua-txt">Toca para subir foto</div><div class="iua-sub">JPG, PNG — máx 2MB</div>`
            }
          </div>
        </div>
        <input type="hidden" id="imgData" value="${v('img')}">
      </div>
      <div class="pf pf-full">
        <label>Emoji (si no hay foto)</label>
        <input type="text" id="pEmoji" value="${v('emoji','◈')}" placeholder="ej: 🐉">
      </div>
      <div class="pf pf-full">
        <label>Nombre del producto *</label>
        <input type="text" id="pNombre" placeholder="ej: Figura Pikachu" value="${v('nombre')}">
      </div>
      <div class="pf">
        <label>Categoría</label>
        <select id="pCat">
          <option value="figura" ${v('cat')==='figura'?'selected':''}>Figura</option>
          <option value="llavero" ${v('cat')==='llavero'?'selected':''}>Llavero</option>
          <option value="pieza" ${v('cat')==='pieza'?'selected':''}>Pieza Industrial</option>
          <option value="proyecto" ${v('cat')==='proyecto'?'selected':''}>Proyecto Mecatrónico</option>
        </select>
      </div>
      <div class="pf">
        <label>Pestaña donde aparece</label>
        <select id="pTab">
          <option value="tienda" ${v('tab','tienda')==='tienda'?'selected':''}>Figuras & Llaveros</option>
          <option value="industrial" ${v('tab')==='industrial'?'selected':''}>Piezas Industriales</option>
          <option value="mecat" ${v('tab')==='mecat'?'selected':''}>Proyectos Mecatrónicos</option>
        </select>
      </div>
      <div class="pf pf-full">
        <label>Descripción</label>
        <textarea id="pDesc" placeholder="Describe el producto...">${v('desc')}</textarea>
      </div>
      <div class="pf">
        <label>Precio de venta (S/) *</label>
        <input type="number" id="pPrecio" placeholder="ej: 12.00" step="0.50" min="0" value="${v('precio')}">
      </div>
      <div class="pf">
        <label>Stock (-1 = ilimitado/bajo pedido)</label>
        <input type="number" id="pStock" value="${v('stock',-1)}" min="-1">
      </div>
      <div class="pf">
        <label>Gramos de filamento (aprox.)</label>
        <input type="number" id="pGramos" placeholder="ej: 50" value="${v('gramos',0)}">
      </div>
      <div class="pf">
        <label>Horas de impresión (aprox.)</label>
        <input type="number" id="pHoras" placeholder="ej: 3.5" step="0.1" value="${v('horas',0)}">
      </div>
      <div class="pf pf-full">
        <label>Colores disponibles (separados por coma)</label>
        <input type="text" id="pColores" value="${v('colores',['Blanco','Negro']).join(', ')}" placeholder="Blanco, Negro, Verde claro, Pintado">
      </div>
      <div class="pf pf-full" style="display:flex;gap:24px;align-items:center;flex-wrap:wrap">
        <label class="toggle-wrap">
          <span class="toggle"><input type="checkbox" id="pPintado" ${v('pintado')?'checked':''}><span class="toggle-slider"></span></span>
          Requiere pintado
        </label>
        <label class="toggle-wrap">
          <span class="toggle"><input type="checkbox" id="pNuevo" ${v('nuevo',true)?'checked':''}><span class="toggle-slider"></span></span>
          Marcar como nuevo
        </label>
        <label class="toggle-wrap">
          <span class="toggle"><input type="checkbox" id="pActivo" ${v('activo',true)?'checked':''}><span class="toggle-slider"></span></span>
          Producto activo (visible)
        </label>
      </div>
      <div class="pf pf-full">
        <button class="save-prod-btn" onclick="saveProduct()">${editId?'💾 Guardar cambios':'+ Publicar producto'}</button>
      </div>
    </div>`;
}

function triggerImgUpload() {
  document.getElementById('imgFileInput').click();
}
function handleImgUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 2*1024*1024) { showToast('Imagen muy grande (máx 2MB)', 'error'); return; }
  const reader = new FileReader();
  reader.onload = ev => {
    const data = ev.target.result;
    document.getElementById('imgData').value = data;
    document.getElementById('imgPreviewContainer').innerHTML =
      `<div class="img-preview" id="imgPreview" style="display:block;background-image:url('${data}')"></div>`;
  };
  reader.readAsDataURL(file);
}

function saveProduct() {
  const nombre = document.getElementById('pNombre')?.value.trim();
  const precio = parseFloat(document.getElementById('pPrecio')?.value);
  if (!nombre || isNaN(precio)) { showToast('Completa nombre y precio', 'error'); return; }

  const prod = {
    id: editingProductId || 'p' + Date.now(),
    nombre,
    cat:     document.getElementById('pCat').value,
    tab:     document.getElementById('pTab').value,
    desc:    document.getElementById('pDesc').value,
    precio,
    stock:   parseInt(document.getElementById('pStock').value) || -1,
    gramos:  parseFloat(document.getElementById('pGramos').value) || 0,
    horas:   parseFloat(document.getElementById('pHoras').value) || 0,
    colores: document.getElementById('pColores').value.split(',').map(s=>s.trim()).filter(Boolean),
    pintado: document.getElementById('pPintado').checked,
    nuevo:   document.getElementById('pNuevo').checked,
    activo:  document.getElementById('pActivo').checked,
    img:     document.getElementById('imgData').value || '',
    emoji:   document.getElementById('pEmoji').value || '◈',
  };

  if (editingProductId) {
    const idx = productos.findIndex(p=>p.id===editingProductId);
    if (idx !== -1) productos[idx] = prod;
    showToast('Producto actualizado ✓', 'success');
  } else {
    productos.unshift(prod);
    showToast('Producto publicado ✓', 'success');
  }
  saveProductos();
  editingProductId = null;
  renderAdminPanel();
  // refresh store if open
  renderFeatured();
  renderStore();
}

function renderProductList() {
  if (!productos.length) return '<p style="color:var(--tx3);text-align:center;padding:32px">No hay productos aún.</p>';
  return `<div class="admin-prod-list">
    ${productos.map(p=>`
      <div class="ap-item">
        <div class="api-img" style="${p.img?`background-image:url('${p.img}')`:''}">${p.img?'':p.emoji||'◈'}</div>
        <div class="api-info">
          <div class="api-name">${p.nombre} ${!p.activo?'<span style="color:var(--tx3);font-size:11px">(oculto)</span>':''}</div>
          <div class="api-meta">S/ ${p.precio.toFixed(2)} · ${p.cat} · ${p.tab} · Stock: ${p.stock===-1?'∞':p.stock}</div>
        </div>
        <div class="api-actions">
          <button class="api-btn" onclick="editProduct('${p.id}')">✏ Editar</button>
          <button class="api-btn" onclick="toggleActive('${p.id}')">${p.activo?'👁 Ocultar':'👁 Mostrar'}</button>
          <button class="api-btn del" onclick="deleteProduct('${p.id}')">🗑</button>
        </div>
      </div>`).join('')}
  </div>`;
}

function editProduct(id) {
  document.querySelector('.at').click();
  setTimeout(()=>{
    document.getElementById('adminTabContent').innerHTML = renderAddForm(id);
    document.getElementById('adminTabContent').scrollIntoView({behavior:'smooth'});
  },100);
}
function toggleActive(id) {
  const p = productos.find(x=>x.id===id);
  if (p) { p.activo=!p.activo; saveProductos(); renderAdminPanel(); renderStore(); renderFeatured(); }
}
function deleteProduct(id) {
  if (!confirm('¿Eliminar este producto?')) return;
  productos = productos.filter(p=>p.id!==id);
  saveProductos();
  renderAdminPanel();
  renderStore();
  renderFeatured();
  showToast('Producto eliminado', 'error');
}

function renderSettings() {
  return `<div style="display:flex;flex-direction:column;gap:20px;max-width:500px">
    <div class="pf"><label>Número de WhatsApp</label><input type="text" value="${CFG.WA}" id="cfgWA" placeholder="51XXXXXXXXX"></div>
    <div class="pf"><label>Nombre de la empresa</label><input type="text" value="${CFG.EMPRESA}" id="cfgEmpresa"></div>
    <div class="pf"><label>Técnico responsable</label><input type="text" value="${CFG.TECNICO}" id="cfgTecnico"></div>
    <button class="save-prod-btn" onclick="saveSettings()">💾 Guardar configuración</button>
    <hr style="border-color:var(--b1)">
    <div>
      <p style="font-size:13px;color:var(--tx2);margin-bottom:12px">⚠ Zona peligrosa</p>
      <button class="api-btn del" onclick="resetAllProducts()" style="width:100%;padding:10px">🗑 Restablecer productos de ejemplo</button>
    </div>
  </div>`;
}
function saveSettings() {
  CFG.WA      = document.getElementById('cfgWA').value.trim() || CFG.WA;
  CFG.EMPRESA = document.getElementById('cfgEmpresa').value.trim() || CFG.EMPRESA;
  CFG.TECNICO = document.getElementById('cfgTecnico').value.trim() || CFG.TECNICO;
  showToast('Configuración guardada ✓', 'success');
}
function resetAllProducts() {
  if (!confirm('¿Restablecer todos los productos de ejemplo? Se perderán los cambios.')) return;
  productos = getDefaultProducts();
  saveProductos();
  renderAdminPanel();
  renderStore();
  renderFeatured();
  showToast('Productos restablecidos ✓', 'success');
}

// ══ TOAST ════════════════════════════
let toastTimer;
function showToast(msg, type='') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>{ t.classList.remove('show'); }, 2800);
}

// ══ SCROLL NAV ═══════════════════════
window.addEventListener('scroll', () => {
  const n = document.getElementById('nav');
  if (n) n.style.background = window.scrollY>50 ? 'rgba(7,7,8,1)' : 'rgba(7,7,8,.96)';
});

// ══ INIT ═════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  loadProductos();
  loadCarrito();
  updateCartBadge();
  goTab('inicio');
});
