let usuarioActual = null;
let pestanaActiva = null;
let filtroProveedorStock = "TODOS";
let textoBusquedaStock = "";
let turnoActualStock = "Cierre / Noche";
let observacionPedido = "";
let mensajeEstado = "";
let imagenCierreDataUrl = "";
let nombreArchivoCierre = "";

const PROVEEDORES_LISTA = ["HELADO", "PAN", "DEPOSITO", "GOURMET", "PAPELERIA"];

const DATOS_APP = {
  cierres: [
    {
      fecha: "11/12/2026",
      turno: "Noche",
      responsable: "Sofía",
      burgerCo: 1480000,
      gourmet: 390000,
      efectivoPedidosYa: 85000,
      pedidosYaTarjeta: 210000,
      mercadoPago: 320000,
      cuentaCorriente: 45000,
      diferencia: 0,
      comprobante: "",
      imagen: ""
    }
  ],
  stock: [
    { id: "INS-001", insumo: "Aceite Freidora Bidón 5 L", categoria: "Freidora", destino: "DEPOSITO", unidad: "Bidón 5 L", ideal: 10, minimo: 4, actual: 8, pedidoManual: null },
    { id: "INS-021", insumo: "Chipas Caja 15 Bolsas (240 und)", categoria: "Panadería", destino: "PAN", unidad: "Caja 240 und", ideal: 3, minimo: 1, actual: 1, pedidoManual: null },
    { id: "INS-022", insumo: "Medialunas Caja 150 und", categoria: "Panadería", destino: "PAN", unidad: "Caja 150 und", ideal: 3, minimo: 1, actual: 1, pedidoManual: null },
    { id: "INS-043", insumo: "Bolsa Chica Co Papel x 100 und", categoria: "Papelería", destino: "PAPELERIA", unidad: "Paq 100 und", ideal: 8, minimo: 3, actual: 5, pedidoManual: null },
    { id: "INS-058", insumo: "Papel Térmico Comandera 80x30", categoria: "Papelería", destino: "PAPELERIA", unidad: "Unidad", ideal: 15, minimo: 5, actual: 10, pedidoManual: null },
    { id: "INS-H01", insumo: "Helado Base / Balde (Completar catálogo)", categoria: "Heladería", destino: "HELADO", unidad: "Balde", ideal: 4, minimo: 1, actual: 2, pedidoManual: null },
    { id: "INS-G01", insumo: "Insumo Gourmet (Completar catálogo)", categoria: "Gourmet", destino: "GOURMET", unidad: "Unidad", ideal: 5, minimo: 2, actual: 3, pedidoManual: null }
  ],
  precios: [
    { fecha: "11/12/2026", proveedor: "DEPOSITO", articulo: "Cheddar en Feta x Caja 840 und", precio: 156816, anterior: 148000, variacion: "+6.0%", alerta: "📈 SUBIÓ >5%" }
  ]
};

function formatoPesos(valor) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: CONFIG_BC.moneda || "ARS",
    maximumFractionDigits: 0
  }).format(Number(valor || 0));
}

function inicializarApp() {
  document.getElementById("btnCerrarSesion").addEventListener("click", cerrarSesion);
  const guardado = sessionStorage.getItem("bc_usuario_id");
  if (guardado) {
    const encontrado = ROLES_BC.usuarios.find(u => u.id === guardado);
    if (encontrado) {
      activarSesion(encontrado);
      return;
    }
  }
  mostrarPantallaLogin();
}

function mostrarPantallaLogin() {
  usuarioActual = null;
  pestanaActiva = null;
  document.getElementById("barraSesion").style.display = "none";
  document.getElementById("barraPestanas").style.display = "none";

  const cont = document.getElementById("contenedorPrincipal");
  cont.innerHTML = `
    <div class="bc-login-card">
      <div class="bc-logos-wrap">
        <span class="bc-logo-chip">
          <img src="logo-burgerco.png" alt="Burger Co" onerror="this.style.display='none'" />
          BURGER CO
        </span>
        <span class="bc-logo-chip" style="border: 1px solid #e5e7eb;">
          <img src="logo-gourmet.png" alt="Gourmet" onerror="this.style.display='none'" />
          GOURMET
        </span>
      </div>
      <h2>Centro Logístico Villa Urquiza</h2>
      <p class="bc-login-sub">Ingresá con tu usuario y clave asignada.</p>
      <form id="formLogin">
        <div class="bc-campo">
          <label for="inputUsuario">Usuario</label>
          <input id="inputUsuario" type="text" placeholder="Ej: Sofía, Milagros, Hernán, Diego" required />
        </div>
        <div class="bc-campo">
          <label for="inputPin">Clave / PIN</label>
          <input id="inputPin" type="password" placeholder="••••" required />
        </div>
        <p id="mensajeErrorLogin" style="color: #9f0712; font-size: 13px; font-weight: 700; min-height: 18px; margin-bottom: 10px;"></p>
        <button type="submit" class="bc-btn-primario">Ingresar</button>
      </form>
    </div>
  `;

  document.getElementById("formLogin").addEventListener("submit", (e) => {
    e.preventDefault();
    const nombreIngresado = document.getElementById("inputUsuario").value.trim().toLowerCase();
    const pinIngresado = document.getElementById("inputPin").value.trim();

    const usuario = ROLES_BC.usuarios.find(
      u => (u.nombre.toLowerCase() === nombreIngresado || u.id.toLowerCase() === nombreIngresado) && u.pin === pinIngresado
    );

    if (!usuario) {
      document.getElementById("mensajeErrorLogin").textContent = "Usuario o clave incorrectos.";
      return;
    }

    sessionStorage.setItem("bc_usuario_id", usuario.id);
    activarSesion(usuario);
  });
}

function activarSesion(usuario) {
  usuarioActual = usuario;
  pestanaActiva = usuarioActual.pestanasPermitidas[0];
  document.getElementById("barraSesion").style.display = "flex";
  document.getElementById("barraPestanas").style.display = "flex";
  document.getElementById("textoUsuarioActivo").textContent = `${usuarioActual.nombre} (${usuarioActual.cargo})`;
  cargarDatosDesdeSheet();
  renderizarTodo();
}

async function cargarDatosDesdeSheet() {
  if (!CONFIG_BC.apiUrl || CONFIG_BC.apiUrl.includes("PEGA_AQUI")) return;
  try {
    const resp = await fetch(CONFIG_BC.apiUrl);
    const data = await resp.json();
    if (data && data.ok) {
      if (Array.isArray(data.items) && data.items.length > 0) {
        DATOS_APP.stock = data.items.map(it => ({
          ...it,
          actual: Number(it.actual || 0),
          ideal: Number(it.ideal || 0),
          minimo: Number(it.minimo || 0),
          pedidoManual: null
        }));
      }
      if (Array.isArray(data.cierres) && data.cierres.length > 0) {
        DATOS_APP.cierres = data.cierres;
      }
      renderizarVistaActiva();
    }
  } catch (err) {
    // Mantiene datos locales si aún no hay conexión
  }
}

function cerrarSesion() {
  sessionStorage.removeItem("bc_usuario_id");
  mostrarPantallaLogin();
}

function renderizarTodo() {
  if (!usuarioActual) {
    mostrarPantallaLogin();
    return;
  }
  document.getElementById("badgeRol").textContent = usuarioActual.etiquetaRol;
  renderizarPestanas();
  renderizarVistaActiva();
}

function renderizarPestanas() {
  const nav = document.getElementById("barraPestanas");
  const visibles = CONFIG_BC.pestanas.filter(p => usuarioActual.pestanasPermitidas.includes(p.id));
  nav.innerHTML = visibles
    .map(p => `
      <button class="bc-tab-btn ${p.id === pestanaActiva ? "activa" : ""}" onclick="cambiarPestana('${p.id}')">
        ${p.etiqueta}
      </button>
    `)
    .join("");
}

function cambiarPestana(idPestana) {
  pestanaActiva = idPestana;
  mensajeEstado = "";
  renderizarTodo();
}

function calcularAPedir(item) {
  if (item.pedidoManual !== null && item.pedidoManual !== undefined && !isNaN(Number(item.pedidoManual))) {
    return Math.max(0, Number(item.pedidoManual));
  }
  return Math.max(0, Number(item.ideal || 0) - Number(item.actual || 0));
}

function ajustarStock(idInsumo, delta) {
  const item = DATOS_APP.stock.find(s => s.id === idInsumo);
  if (!item) return;
  item.actual = Math.max(0, Number(item.actual || 0) + delta);
  item.pedidoManual = null;
  renderizarVistaActiva();
}

function fijarStockDirecto(idInsumo, valor) {
  const item = DATOS_APP.stock.find(s => s.id === idInsumo);
  if (!item) return;
  const num = Number(valor);
  if (!isNaN(num) && num >= 0) {
    item.actual = num;
    item.pedidoManual = null;
    renderizarVistaActiva();
  }
}

function fijarCantidadAPedir(idInsumo, valor) {
  const item = DATOS_APP.stock.find(s => s.id === idInsumo);
  if (!item) return;
  const num = Number(valor);
  item.pedidoManual = (!isNaN(num) && num >= 0) ? num : 0;
  renderizarVistaActiva();
}

function obtenerEstadoStock(item) {
  const actual = Number(item.actual || 0);
  const minimo = Number(item.minimo || 0);
  const ideal = Number(item.ideal || 0);
  if (actual <= minimo) {
    return { texto: "🚨 Crítico", clase: "estado-critico" };
  }
  if (actual < ideal) {
    return { texto: "⚠️ Reponer", clase: "estado-reponer" };
  }
  return { texto: "✅ OK", clase: "estado-ok" };
}

async function enviarConteoAlSheets() {
  if (!CONFIG_BC.apiUrl || CONFIG_BC.apiUrl.includes("PEGA_AQUI")) {
    mensajeEstado = "Conteo actualizado en pantalla. Pegá la URL /exec de Apps Script en config.js para guardar en Sheets y enviar mail.";
    renderizarVistaActiva();
    return;
  }

  mensajeEstado = "Guardando conteo en Sheets y verificando alertas críticas...";
  renderizarVistaActiva();

  const payloadItems = DATOS_APP.stock.map(it => ({
    ...it,
    aPedir: calcularAPedir(it)
  }));

  try {
    const resp = await fetch(CONFIG_BC.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        accion: "guardar_conteo",
        responsable: usuarioActual ? usuarioActual.nombre : "Equipo",
        turno: turnoActualStock,
        items: payloadItems
      })
    });
    const data = await resp.json();
    if (data.ok) {
      mensajeEstado = `Conteo guardado en Sheets. Alertas detectadas: ${data.avisosGenerados} (${data.criticosCount} críticos)${data.mailEnviado ? " · Mail enviado a tu correo." : "."}`;
    } else {
      mensajeEstado = "Error al guardar conteo: " + (data.error || "");
    }
  } catch (err) {
    mensajeEstado = "Error de conexión con Sheets: " + err.message;
  }
  renderizarVistaActiva();
}

function manejarImagenCierre(inputElement) {
  const archivo = inputElement.files && inputElement.files[0];
  if (!archivo) return;
  nombreArchivoCierre = archivo.name;
  const reader = new FileReader();
  reader.onload = function (ev) {
    imagenCierreDataUrl = ev.target.result || "";
    renderizarVistaActiva();
  };
  reader.readAsDataURL(archivo);
}

async function guardarCierreDesdeApp(e) {
  e.preventDefault();
  const nuevoCierre = {
    fecha: document.getElementById("cierreFecha").value.trim(),
    turno: document.getElementById("cierreTurno").value,
    responsable: document.getElementById("cierreResponsable").value.trim() || (usuarioActual ? usuarioActual.nombre : "Equipo"),
    burgerCo: Number(document.getElementById("cierreBurgerCo").value || 0),
    gourmet: Number(document.getElementById("cierreGourmet").value || 0),
    efectivoPedidosYa: Number(document.getElementById("cierreEfvoPy").value || 0),
    pedidosYaTarjeta: Number(document.getElementById("cierrePyTarj").value || 0),
    mercadoPago: Number(document.getElementById("cierreMercadoPago").value || 0),
    cuentaCorriente: Number(document.getElementById("cierreCtaCte").value || 0),
    diferencia: Number(document.getElementById("cierreDiferencia").value || 0),
    comprobante: nombreArchivoCierre || document.getElementById("cierreComprobante").value.trim(),
    imagen: imagenCierreDataUrl
  };

  DATOS_APP.cierres.unshift(nuevoCierre);
  imagenCierreDataUrl = "";
  nombreArchivoCierre = "";

  if (!CONFIG_BC.apiUrl || CONFIG_BC.apiUrl.includes("PEGA_AQUI")) {
    mensajeEstado = "Cierre agregado en la app. Conectá apiUrl en config.js para guardarlo en CIERRES_CAJA.";
    renderizarVistaActiva();
    return;
  }

  mensajeEstado = "Guardando cierre de caja en Google Sheets...";
  renderizarVistaActiva();

  try {
    const resp = await fetch(CONFIG_BC.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        accion: "guardar_cierre",
        usuario: usuarioActual ? usuarioActual.nombre : "Equipo",
        cierre: {
          fecha: nuevoCierre.fecha,
          turno: nuevoCierre.turno,
          responsable: nuevoCierre.responsable,
          burgerCo: nuevoCierre.burgerCo,
          gourmet: nuevoCierre.gourmet,
          efectivoPedidosYa: nuevoCierre.efectivoPedidosYa,
          pedidosYaTarjeta: nuevoCierre.pedidosYaTarjeta,
          mercadoPago: nuevoCierre.mercadoPago,
          cuentaCorriente: nuevoCierre.cuentaCorriente,
          diferencia: nuevoCierre.diferencia,
          comprobante: nuevoCierre.comprobante
        }
      })
    });
    const data = await resp.json();
    mensajeEstado = data.ok ? "Cierre de caja guardado en CIERRES_CAJA." : ("Error: " + (data.error || ""));
  } catch (err) {
    mensajeEstado = "Guardado en pantalla; error al sincronizar con Sheets: " + err.message;
  }
  renderizarVistaActiva();
}

async function generarPedidoProveedorPDF(proveedor) {
  const itemsProveedor = DATOS_APP.stock
    .filter(s => s.destino === proveedor)
    .map(s => ({
      id: s.id,
      insumo: s.insumo,
      unidad: s.unidad || "",
      actual: Number(s.actual || 0),
      ideal: Number(s.ideal || 0),
      minimo: Number(s.minimo || 0),
      aPedir: calcularAPedir(s),
      estado: obtenerEstadoStock(s).texto
    }))
    .filter(it => it.aPedir > 0);

  if (itemsProveedor.length === 0) {
    mensajeEstado = `No hay ítems con cantidad a pedir para ${proveedor}. Cargá un stock menor al ideal o editá "A pedir" en la tarjeta.`;
    renderizarVistaActiva();
    return;
  }

  if (!CONFIG_BC.apiUrl || CONFIG_BC.apiUrl.includes("PEGA_AQUI")) {
    mensajeEstado = `Para generar el PDF de ${proveedor} en Google Drive, pegá primero la URL /exec en config.js.`;
    renderizarVistaActiva();
    return;
  }

  mensajeEstado = `Generando PDF de pedido para ${proveedor} (${itemsProveedor.length} ítems)...`;
  renderizarVistaActiva();

  try {
    const resp = await fetch(CONFIG_BC.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        accion: "generar_pedido_pdf",
        proveedor: proveedor,
        responsable: usuarioActual ? usuarioActual.nombre : "Gerencia",
        observacion: observacionPedido,
        itemsPedido: itemsProveedor
      })
    });
    const data = await resp.json();
    if (data.ok) {
      mensajeEstado = `PDF generado y guardado en 01_Pedidos_PDF: ${data.nombreArchivo}`;
    } else {
      mensajeEstado = "Error al generar PDF: " + (data.error || "");
    }
  } catch (err) {
    mensajeEstado = "Error al generar PDF: " + err.message;
  }
  renderizarVistaActiva();
}

function renderizarVistaActiva() {
  const cont = document.getElementById("contenedorPrincipal");

  if (!usuarioActual || !usuarioActual.pestanasPermitidas.includes(pestanaActiva)) {
    cont.innerHTML = `<div class="bc-card alerta">Sin permisos para esta vista.</div>`;
    return;
  }

  if (pestanaActiva === "panorama") {
    const ultimo = DATOS_APP.cierres[0] || { burgerCo: 0, gourmet: 0 };
    const totalAgrupado = Number(ultimo.burgerCo || 0) + Number(ultimo.gourmet || 0);
    const criticos = DATOS_APP.stock.filter(s => Number(s.actual || 0) <= Number(s.minimo || 0)).length;
    const aReponer = DATOS_APP.stock.filter(s => Number(s.actual || 0) > Number(s.minimo || 0) && Number(s.actual || 0) < Number(s.ideal || 0)).length;

    cont.innerHTML = `
      <div class="bc-grid">
        <div class="bc-card">
          <div class="bc-card-titulo">Burger Co · Último Cierre</div>
          <div class="bc-card-valor">${formatoPesos(ultimo.burgerCo)}</div>
        </div>
        <div class="bc-card destacada">
          <div class="bc-card-titulo">Gourmet · Último Cierre</div>
          <div class="bc-card-valor">${formatoPesos(ultimo.gourmet)}</div>
        </div>
        <div class="bc-card destacada">
          <div class="bc-card-titulo">Total Burger Co + Gourmet</div>
          <div class="bc-card-valor">${formatoPesos(totalAgrupado)}</div>
        </div>
        <div class="bc-card ${criticos > 0 ? "alerta" : ""}">
          <div class="bc-card-titulo">Paneo Stock (${DATOS_APP.stock.length} ítems)</div>
          <div class="bc-card-valor" style="font-size: 15px; font-family: inherit; margin-top: 6px;">
            ${criticos} críticos · ${aReponer} a reponer
          </div>
        </div>
      </div>

      <div class="bc-card" style="margin-bottom: 12px; padding: 14px 18px;">
        <div class="bc-card-titulo" style="margin-bottom: 2px;">Paneo General · Burger Co &amp; Gourmet (Villa Urquiza)</div>
        <p style="font-size: 13px; color: #6b7280;">Vista rápida y limpia del stock general para revisar el local de un vistazo.</p>
      </div>

      <div class="bc-tabla-wrap">
        <table>
          <thead>
            <tr>
              <th>Insumo</th>
              <th>Proveedor</th>
              <th>Stock actual</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            ${DATOS_APP.stock.map(item => {
              const estado = obtenerEstadoStock(item);
              return `
                <tr>
                  <td><strong>${item.insumo}</strong></td>
                  <td>${item.destino}</td>
                  <td style="font-family: var(--font-mono); font-weight: 700;">${item.actual}</td>
                  <td><span class="bc-estado-pill ${estado.clase}">${estado.texto}</span></td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
    return;
  }

  if (pestanaActiva === "caja") {
    const hoyStr = new Date().toLocaleDateString("es-AR");
    cont.innerHTML = `
      ${mensajeEstado ? `
        <div class="bc-card destacada" style="margin-bottom: 16px; padding: 12px 16px;">
          <strong style="font-size: 13px;">${mensajeEstado}</strong>
        </div>
      ` : ""}

      <div class="bc-card" style="margin-bottom: 18px;">
        <h3 style="font-size: 16px; font-weight: 800; margin-bottom: 12px;">Cargar Cierre de Caja · Burger Co &amp; Gourmet</h3>
        <form id="formCierreCaja" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 12px;">
          <div class="bc-campo" style="margin-bottom: 0;">
            <label for="cierreFecha">Fecha</label>
            <input id="cierreFecha" type="text" value="${hoyStr}" required />
          </div>
          <div class="bc-campo" style="margin-bottom: 0;">
            <label for="cierreTurno">Turno</label>
            <select id="cierreTurno">
              <option value="Mañana">Mañana</option>
              <option value="Tarde">Tarde</option>
              <option value="Noche" selected>Noche</option>
            </select>
          </div>
          <div class="bc-campo" style="margin-bottom: 0;">
            <label for="cierreResponsable">Responsable</label>
            <input id="cierreResponsable" type="text" value="${usuarioActual.nombre}" required />
          </div>
          <div class="bc-campo" style="margin-bottom: 0;">
            <label for="cierreBurgerCo">Burger Co ($)</label>
            <input id="cierreBurgerCo" type="number" step="0.01" min="0" placeholder="0" required />
          </div>
          <div class="bc-campo" style="margin-bottom: 0;">
            <label for="cierreGourmet">Gourmet ($)</label>
            <input id="cierreGourmet" type="number" step="0.01" min="0" placeholder="0" required />
          </div>
          <div class="bc-campo" style="margin-bottom: 0;">
            <label for="cierreMercadoPago">Mercado Pago ($)</label>
            <input id="cierreMercadoPago" type="number" step="0.01" min="0" placeholder="0" />
          </div>
          <div class="bc-campo" style="margin-bottom: 0;">
            <label for="cierreEfvoPy">Efvo PedidosYa ($)</label>
            <input id="cierreEfvoPy" type="number" step="0.01" min="0" placeholder="0" />
          </div>
          <div class="bc-campo" style="margin-bottom: 0;">
            <label for="cierrePyTarj">PedidosYa Tarjeta ($)</label>
            <input id="cierrePyTarj" type="number" step="0.01" min="0" placeholder="0" />
          </div>
          <div class="bc-campo" style="margin-bottom: 0;">
            <label for="cierreCtaCte">Cuenta Corriente ($)</label>
            <input id="cierreCtaCte" type="number" step="0.01" min="0" placeholder="0" />
          </div>
          <div class="bc-campo" style="margin-bottom: 0;">
            <label for="cierreDiferencia">Diferencia ($)</label>
            <input id="cierreDiferencia" type="number" step="0.01" placeholder="0" />
          </div>
          <div class="bc-campo" style="margin-bottom: 0;">
            <label for="cierreImagen">Foto / Imagen del Cierre</label>
            <input id="cierreImagen" type="file" accept="image/*" onchange="manejarImagenCierre(this)" />
            ${nombreArchivoCierre ? `<span style="font-size: 11px; color: #16a34a; font-weight: 700; display: block; margin-top: 4px;">Adjuntada: ${nombreArchivoCierre}</span>` : ""}
            ${imagenCierreDataUrl ? `<img src="${imagenCierreDataUrl}" alt="Vista previa cierre" class="bc-preview-img" />` : ""}
          </div>
          <div class="bc-campo" style="margin-bottom: 0;">
            <label for="cierreComprobante">Nota o link de comprobante</label>
            <input id="cierreComprobante" type="text" placeholder="Opcional: detalle o link" />
          </div>
          <div style="display: flex; align-items: flex-end; grid-column: 1 / -1;">
            <button type="submit" class="bc-btn-primario">Guardar Cierre</button>
          </div>
        </form>
      </div>

      <div class="bc-tabla-wrap">
        <table>
          <thead>
            <tr>
              <th>Fecha</th><th>Turno</th><th>Responsable</th>
              <th>Burger Co</th><th>Gourmet</th><th>Mercado Pago</th>
              <th>Efvo PY</th><th>PY Tarj.</th><th>Cta. Cte.</th><th>Dif.</th><th>Imagen</th>
            </tr>
          </thead>
          <tbody>
            ${DATOS_APP.cierres.map(c => `
              <tr>
                <td>${c.fecha}</td><td>${c.turno}</td><td><strong>${c.responsable}</strong></td>
                <td>${formatoPesos(c.burgerCo)}</td><td>${formatoPesos(c.gourmet)}</td>
                <td>${formatoPesos(c.mercadoPago)}</td>
                <td>${formatoPesos(c.efectivoPedidosYa)}</td><td>${formatoPesos(c.pedidosYaTarjeta)}</td>
                <td>${formatoPesos(c.cuentaCorriente)}</td><td>${formatoPesos(c.diferencia)}</td>
                <td>${c.imagen ? `<a href="${c.imagen}" target="_blank" style="color: var(--brand-blue); font-weight: 700;">Ver foto</a>` : (c.comprobante || "-")}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById("formCierreCaja").addEventListener("submit", guardarCierreDesdeApp);
    return;
  }

  if (pestanaActiva === "stock") {
    const filtrados = DATOS_APP.stock.filter(s => {
      const pasaProv = filtroProveedorStock === "TODOS" || s.destino === filtroProveedorStock;
      const pasaTexto = s.insumo.toLowerCase().includes(textoBusquedaStock.toLowerCase());
      return pasaProv && pasaTexto;
    });

    const puedeArmarPDF = usuarioActual && usuarioActual.nivel === "MAIN_ACCESS";

    cont.innerHTML = `
      <div class="bc-picker-toolbar">
        <input
          id="buscadorStock"
          class="bc-buscador"
          style="max-width: 260px;"
          type="text"
          placeholder="Buscar insumo..."
          value="${textoBusquedaStock}"
        />
        <div class="bc-filtros">
          <button class="bc-filtro-btn ${filtroProveedorStock === "TODOS" ? "activo" : ""}" onclick="setFiltroProveedor('TODOS')">Todos</button>
          ${PROVEEDORES_LISTA.map(prov => `
            <button class="bc-filtro-btn ${filtroProveedorStock === prov ? "activo" : ""}" onclick="setFiltroProveedor('${prov}')">${prov}</button>
          `).join("")}
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <select onchange="turnoActualStock = this.value" style="padding: 8px 10px; border-radius: 8px; border: 1px solid #d1d5dc; background: #fff;">
            <option value="Apertura / Mañana" ${turnoActualStock === "Apertura / Mañana" ? "selected" : ""}>Apertura / Mañana</option>
            <option value="Cierre / Noche" ${turnoActualStock === "Cierre / Noche" ? "selected" : ""}>Cierre / Noche</option>
          </select>
          <button class="bc-btn-primario" style="width: auto; padding: 9px 14px;" onclick="enviarConteoAlSheets()">Enviar conteo y alertar</button>
        </div>
      </div>

      ${puedeArmarPDF ? `
        <div class="bc-card" style="margin-bottom: 16px; padding: 14px 16px;">
          <div class="bc-card-titulo" style="margin-bottom: 8px;">Armar y Exportar Pedido en PDF por Proveedor</div>
          <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px;">
            ${PROVEEDORES_LISTA.map(prov => `
              <button class="bc-filtro-btn activo" onclick="generarPedidoProveedorPDF('${prov}')">PDF ${prov}</button>
            `).join("")}
          </div>
          <input
            type="text"
            class="bc-buscador"
            placeholder="Observación opcional para el PDF del pedido..."
            value="${observacionPedido}"
            onchange="observacionPedido = this.value"
          />
        </div>
      ` : ""}

      ${mensajeEstado ? `
        <div class="bc-card destacada" style="margin-bottom: 16px; padding: 12px 16px;">
          <strong style="font-size: 13px;">${mensajeEstado}</strong>
        </div>
      ` : ""}

      <div class="bc-picker-lista">
        ${filtrados.map(item => {
          const aPedir = calcularAPedir(item);
          const estado = obtenerEstadoStock(item);
          return `
            <div class="bc-picker-item">
              <div>
                <div class="bc-picker-top">
                  <div class="bc-picker-nombre">${item.insumo}</div>
                  <span class="bc-destino-tag">${item.destino}</span>
                </div>
                <div class="bc-picker-meta" style="margin-top: 10px;">
                  <span>Ideal: <strong>${item.ideal}</strong></span>
                  <span>Mínimo: <strong>${item.minimo}</strong></span>
                  <span>A pedir:
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value="${aPedir}"
                      onchange="fijarCantidadAPedir('${item.id}', this.value)"
                      style="width: 58px; padding: 2px 6px; border: 1px solid #d1d5dc; border-radius: 6px; font-family: var(--font-mono); font-weight: 700; color: #c8102e; text-align: right;"
                    />
                  </span>
                </div>
              </div>

              <div class="bc-picker-controles">
                <div style="display: flex; align-items: center; gap: 6px;">
                  <button class="bc-qty-btn" onclick="ajustarStock('${item.id}', -1)">-</button>
                  <input
                    class="bc-qty-input"
                    type="number"
                    min="0"
                    step="any"
                    value="${item.actual}"
                    onchange="fijarStockDirecto('${item.id}', this.value)"
                  />
                  <button class="bc-qty-btn" onclick="ajustarStock('${item.id}', 1)">+</button>
                </div>
                <span class="bc-estado-pill ${estado.clase}">${estado.texto}</span>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    const inputBuscador = document.getElementById("buscadorStock");
    if (inputBuscador) {
      inputBuscador.addEventListener("input", (e) => {
        textoBusquedaStock = e.target.value;
        renderizarVistaActiva();
        const actualizado = document.getElementById("buscadorStock");
        if (actualizado) {
          actualizado.focus();
          actualizado.setSelectionRange(actualizado.value.length, actualizado.value.length);
        }
      });
    }
    return;
  }

  if (pestanaActiva === "precios" && usuarioActual.nivel === "MAIN_ACCESS") {
    cont.innerHTML = `
      <div class="bc-tabla-wrap">
        <table>
          <thead>
            <tr>
              <th>Fecha</th><th>Proveedor</th><th>Artículo</th>
              <th>Precio Actual</th><th>Precio Anterior</th><th>Variación</th><th>Alerta</th>
            </tr>
          </thead>
          <tbody>
            ${DATOS_APP.precios.map(p => `
              <tr>
                <td>${p.fecha}</td><td>${p.proveedor}</td><td>${p.articulo}</td>
                <td>${formatoPesos(p.precio)}</td><td>${formatoPesos(p.anterior)}</td>
                <td>${p.variacion}</td><td>${p.alerta}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }
}

function setFiltroProveedor(prov) {
  filtroProveedorStock = prov;
  renderizarVistaActiva();
}

document.addEventListener("DOMContentLoaded", inicializarApp);

document.addEventListener("DOMContentLoaded", inicializarApp);
document.addEventListener("DOMContentLoaded", inicializarApp);
