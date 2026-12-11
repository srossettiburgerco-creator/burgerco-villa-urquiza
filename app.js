let usuarioActual = null;
let pestanaActiva = null;
let filtroDestinoStock = "TODOS";
let textoBusquedaStock = "";
let turnoActualStock = "Cierre / Noche";
let mensajeEstadoStock = "";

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
      cuentaCorriente: 45000,
      diferencia: 0
    }
  ],
  stock: [
    { id: "INS-001", insumo: "Papas Congeladas (Bolsas)", destino: "DEPO", actual: 4, ideal: 20, minimo: 6 },
    { id: "INS-002", insumo: "Medallón Carne Burger (Cajas)", destino: "DEPO", actual: 12, ideal: 15, minimo: 5 },
    { id: "INS-007", insumo: "Cheddar Fetas (Paquetes)", destino: "DEPO", actual: 3, ideal: 12, minimo: 4 },
    { id: "INS-014", insumo: "Pan Papa Burger (Bolsas)", destino: "PAN", actual: 6, ideal: 25, minimo: 8 },
    { id: "INS-017", insumo: "Pan Pancho (Bolsas)", destino: "PAN", actual: 10, ideal: 10, minimo: 3 }
  ],
  precios: [
    { fecha: "11/12/2026", proveedor: "Depósito Central", articulo: "Cheddar Fetas", precio: 18500, anterior: 17200, variacion: "+7.6%", alerta: "📈 SUBIÓ >5%" }
  ]
};

function formatoPesos(valor) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: CONFIG_BC.moneda,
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
      <span class="bc-badge">BURGER CO · VILLA URQUIZA</span>
      <h2 style="margin-top: 10px;">Acceso al Sistema</h2>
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
  cargarStockDesdeSheet();
  renderizarTodo();
}

async function cargarStockDesdeSheet() {
  if (!CONFIG_BC.apiUrl || CONFIG_BC.apiUrl.includes("PEGA_AQUI")) return;
  try {
    const resp = await fetch(CONFIG_BC.apiUrl);
    const data = await resp.json();
    if (data && data.ok && Array.isArray(data.items) && data.items.length > 0) {
      DATOS_APP.stock = data.items;
      if (pestanaActiva === "stock" || pestanaActiva === "panorama") renderizarVistaActiva();
    }
  } catch (err) {
    // Mantiene datos locales si no hay conexión o aún no se publicó la Web App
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
  mensajeEstadoStock = "";
  renderizarTodo();
}

function ajustarStock(idInsumo, delta) {
  const item = DATOS_APP.stock.find(s => s.id === idInsumo);
  if (!item) return;
  item.actual = Math.max(0, Number(item.actual || 0) + delta);
  renderizarVistaActiva();
}

function fijarStockDirecto(idInsumo, valor) {
  const item = DATOS_APP.stock.find(s => s.id === idInsumo);
  if (!item) return;
  const num = Number(valor);
  if (!isNaN(num) && num >= 0) {
    item.actual = num;
    renderizarVistaActiva();
  }
}

function obtenerEstadoStock(item) {
  if (item.actual <= item.minimo) {
    return { texto: "🚨 Crítico", clase: "estado-critico" };
  }
  if (item.actual < item.ideal) {
    return { texto: "⚠️ Reponer", clase: "estado-reponer" };
  }
  return { texto: "✅ OK", clase: "estado-ok" };
}

async function enviarConteoAlSheets() {
  if (!CONFIG_BC.apiUrl || CONFIG_BC.apiUrl.includes("PEGA_AQUI")) {
    mensajeEstadoStock = "Conteo listo en pantalla. Configurá apiUrl en config.js para enviarlo directo al Google Sheets.";
    renderizarVistaActiva();
    return;
  }

  mensajeEstadoStock = "Enviando conteo al Google Sheets...";
  renderizarVistaActiva();

  try {
    const resp = await fetch(CONFIG_BC.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        accion: "guardar_conteo",
        responsable: usuarioActual ? usuarioActual.nombre : "Equipo",
        turno: turnoActualStock,
        items: DATOS_APP.stock
      })
    });
    const data = await resp.json();
    if (data.ok) {
      mensajeEstadoStock = `Conteo guardado en Sheets y aviso registrado para Sofía (${data.avisosGenerados} ítems bajos/críticos).`;
    } else {
      mensajeEstadoStock = "Error al guardar: " + (data.error || "");
    }
  } catch (err) {
    mensajeEstadoStock = "No se pudo conectar con Sheets: " + err.message;
  }
  renderizarVistaActiva();
}

async function generarPedidoPDF(destino) {
  if (!CONFIG_BC.apiUrl || CONFIG_BC.apiUrl.includes("PEGA_AQUI")) {
    mensajeEstadoStock = `Para generar el PDF de ${destino} en Google Drive, pegá primero la URL de Apps Script en config.js.`;
    renderizarVistaActiva();
    return;
  }

  mensajeEstadoStock = `Generando PDF de pedido (${destino}) en Google Drive...`;
  renderizarVistaActiva();

  try {
    const resp = await fetch(CONFIG_BC.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        accion: "generar_pedido_pdf",
        destino: destino
      })
    });
    const data = await resp.json();
    if (data.ok) {
      mensajeEstadoStock = `PDF guardado en 01_Pedidos_PDF: ${data.nombreArchivo}`;
    } else {
      mensajeEstadoStock = "Error al generar PDF: " + (data.error || "");
    }
  } catch (err) {
    mensajeEstadoStock = "No se pudo generar el PDF: " + err.message;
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
    const ultimo = DATOS_APP.cierres[0];
    const totalAgrupado = ultimo.burgerCo + ultimo.gourmet;
    const totalInsumos = DATOS_APP.stock.length;
    const criticos = DATOS_APP.stock.filter(s => s.actual <= s.minimo).length;
    const aReponer = DATOS_APP.stock.filter(s => s.actual > s.minimo && s.actual < s.ideal).length;

    cont.innerHTML = `
      <div class="bc-grid">
        <div class="bc-card">
          <div class="bc-card-titulo">Ventas Burger Co</div>
          <div class="bc-card-valor">${formatoPesos(ultimo.burgerCo)}</div>
        </div>
        <div class="bc-card destacada">
          <div class="bc-card-titulo">Ventas Gourmet</div>
          <div class="bc-card-valor">${formatoPesos(ultimo.gourmet)}</div>
        </div>
        <div class="bc-card destacada">
          <div class="bc-card-titulo">Total Agrupado</div>
          <div class="bc-card-valor">${formatoPesos(totalAgrupado)}</div>
        </div>
        <div class="bc-card">
          <div class="bc-card-titulo">Estado General Stock (${totalInsumos} ítems)</div>
          <div class="bc-card-valor" style="font-size: 16px; font-family: inherit; margin-top: 4px;">
            ${criticos} críticos · ${aReponer} a reponer
          </div>
        </div>
      </div>

      <div class="bc-card" style="margin-bottom: 12px; padding: 14px 18px;">
        <div class="bc-card-titulo" style="margin-bottom: 2px;">Panorama Superficial de Stock</div>
        <p style="font-size: 13px; color: #6a7282;">Vista general sin detalle operativo para revisar el estado del local de un vistazo.</p>
      </div>

      <div class="bc-tabla-wrap">
        <table>
          <thead>
            <tr>
              <th>Insumo</th>
              <th>Sector</th>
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
    cont.innerHTML = `
      <div class="bc-tabla-wrap">
        <table>
          <thead>
            <tr>
              <th>Fecha</th><th>Turno</th><th>Responsable</th>
              <th>Burger Co</th><th>Gourmet</th><th>Efvo PedidosYa</th>
              <th>PedidosYa Tarj.</th><th>Cta. Cte.</th><th>Diferencia</th>
            </tr>
          </thead>
          <tbody>
            ${DATOS_APP.cierres.map(c => `
              <tr>
                <td>${c.fecha}</td><td>${c.turno}</td><td>${c.responsable}</td>
                <td>${formatoPesos(c.burgerCo)}</td><td>${formatoPesos(c.gourmet)}</td>
                <td>${formatoPesos(c.efectivoPedidosYa)}</td><td>${formatoPesos(c.pedidosYaTarjeta)}</td>
                <td>${formatoPesos(c.cuentaCorriente)}</td><td>${formatoPesos(c.diferencia)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
    return;
  }

  if (pestanaActiva === "stock") {
    const filtrados = DATOS_APP.stock.filter(s => {
      const pasaDestino = filtroDestinoStock === "TODOS" || s.destino === filtroDestinoStock;
      const pasaTexto = s.insumo.toLowerCase().includes(textoBusquedaStock.toLowerCase());
      return pasaDestino && pasaTexto;
    });

    const esGerenteOMain = usuarioActual && usuarioActual.nivel === "MAIN_ACCESS";

    cont.innerHTML = `
      <div class="bc-picker-toolbar">
        <input
          id="buscadorStock"
          class="bc-buscador"
          style="max-width: 300px;"
          type="text"
          placeholder="Buscar insumo..."
          value="${textoBusquedaStock}"
        />
        <div class="bc-filtros">
          <button class="bc-filtro-btn ${filtroDestinoStock === "TODOS" ? "activo" : ""}" onclick="setFiltroDestino('TODOS')">Todos</button>
          <button class="bc-filtro-btn ${filtroDestinoStock === "DEPO" ? "activo" : ""}" onclick="setFiltroDestino('DEPO')">Depósito (DEPO)</button>
          <button class="bc-filtro-btn ${filtroDestinoStock === "PAN" ? "activo" : ""}" onclick="setFiltroDestino('PAN')">Panadería (PAN)</button>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <select onchange="turnoActualStock = this.value" style="padding: 8px 10px; border-radius: 8px; border: 1px solid #d1d5dc; background: #fff;">
            <option value="Apertura / Mañana" ${turnoActualStock === "Apertura / Mañana" ? "selected" : ""}>Apertura / Mañana</option>
            <option value="Cierre / Noche" ${turnoActualStock === "Cierre / Noche" ? "selected" : ""}>Cierre / Noche</option>
          </select>
          <button class="bc-btn-primario" style="width: auto; padding: 9px 14px;" onclick="enviarConteoAlSheets()">Enviar conteo a Sheets</button>
          ${esGerenteOMain ? `
            <button class="bc-filtro-btn activo" onclick="generarPedidoPDF('DEPO')">PDF Pedido DEPO</button>
            <button class="bc-filtro-btn activo" onclick="generarPedidoPDF('PAN')">PDF Pedido PAN</button>
          ` : ""}
        </div>
      </div>

      ${mensajeEstadoStock ? `
        <div class="bc-card destacada" style="margin-bottom: 16px; padding: 12px 16px;">
          <strong style="font-size: 13px;">${mensajeEstadoStock}</strong>
        </div>
      ` : ""}

      <div class="bc-picker-lista">
        ${filtrados.map(item => {
          const aPedir = Math.max(0, item.ideal - item.actual);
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
                  <span>A pedir: <strong>${aPedir}</strong></span>
                </div>
              </div>

              <div class="bc-picker-controles">
                <div style="display: flex; align-items: center; gap: 6px;">
                  <button class="bc-qty-btn" onclick="ajustarStock('${item.id}', -1)">-</button>
                  <input
                    class="bc-qty-input"
                    type="number"
                    min="0"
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

function setFiltroDestino(destino) {
  filtroDestinoStock = destino;
  renderizarVistaActiva();
}

document.addEventListener("DOMContentLoaded", inicializarApp);