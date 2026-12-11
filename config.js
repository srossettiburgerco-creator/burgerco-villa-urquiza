const CONFIG_BC = {
  sucursal: "Burger Co & Gourmet — Villa Urquiza",
  unidades: ["Burger Co (Vinson POS)", "Gourmet (Multimarca)"],
  moneda: "ARS",
  apiUrl: "https://script.google.com/macros/s/AKfycbzc1NJ4YiTQTB500_9m-FswJ0yiWY-6yoHiA3i8OK1jexHkDqru-CFhc1A_GQbQezM/exec",
  pestanas: [
    { id: "panorama", etiqueta: "Panorama General" },
    { id: "caja", etiqueta: "Cierres de Caja" },
    { id: "stock", etiqueta: "Stock y Pedidos" },
    { id: "precios", etiqueta: "Precios y Remitos" }
  ]
};

document.addEventListener("DOMContentLoaded", inicializarApp);
