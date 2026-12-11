const ROLES_BC = {
  usuarios: [
    {
      id: "sofia",
      nombre: "Sofía",
      cargo: "Gerente de local",
      pin: "1020",
      nivel: "MAIN_ACCESS",
      etiquetaRol: "Main Access",
      pestanasPermitidas: ["resumen", "caja", "stock", "precios"]
    },
    {
      id: "milagros",
      nombre: "Milagros",
      cargo: "Asistente",
      pin: "2030",
      nivel: "MAIN_ACCESS",
      etiquetaRol: "Main Access",
      pestanasPermitidas: ["resumen", "caja", "stock", "precios"]
    },
    {
      id: "hernan",
      nombre: "Hernán",
      cargo: "Dirección",
      pin: "3040",
      nivel: "MAIN_ACCESS",
      etiquetaRol: "Main Access",
      pestanasPermitidas: ["resumen", "caja", "stock", "precios"]
    },
    {
      id: "diego",
      nombre: "Diego",
      cargo: "Gerente de turno",
      pin: "4050",
      nivel: "TURNO_OPERATIVO",
      etiquetaRol: "Turno (Caja y Stock)",
      pestanasPermitidas: ["caja", "stock"]
    }
  ]
};