// ============================================================
//  Menú inferior: muestra una sola sección a la vez
//  Cada botón del menú (en index.html) tiene data-seccion="id-de-la-sección".
// ============================================================

const SECCIONES = ["seccion-nuevo", "seccion-historial", "seccion-resumen", "seccion-pdf", "seccion-respaldo"];
// Solo estas secciones usan el selector de período y el total del encabezado
const USAN_PERIODO = ["seccion-historial", "seccion-resumen"];

let seccionActual = null; // la sección que se está viendo

// Muestra la sección pedida, oculta las otras y marca el botón elegido.
// También la usa app.js: al tocar ✏️ en el historial salta al formulario.
function mostrarSeccion(id) {
  seccionActual = id;
  for (const s of SECCIONES) $(s).classList.toggle("oculta", s !== id);
  for (const boton of document.querySelectorAll("#menu button")) {
    const elegido = boton.dataset.seccion === id;
    boton.classList.toggle("activa", elegido);
    // aria-current le avisa a los lectores de pantalla cuál es la pestaña actual
    if (elegido) boton.setAttribute("aria-current", "page");
    else boton.removeAttribute("aria-current");
  }
  // El selector de período y el total solo se ven donde sirven
  const usaPeriodo = USAN_PERIODO.includes(id);
  $("periodo").hidden = !usaPeriodo;
  $("total").hidden = !usaPeriodo;
  window.scrollTo(0, 0); // vuelve arriba al cambiar de sección
}

// Al tocar un botón del menú, va a su sección
for (const boton of document.querySelectorAll("#menu button")) {
  boton.addEventListener("click", () => {
    const destino = boton.dataset.seccion;
    // Si venías de editar un gasto y entrás a "Nuevo" desde el menú, el formulario
    // vuelve a modo "Nuevo gasto" (en vez de quedar con el gasto viejo cargado)
    if (destino === "seccion-nuevo" && seccionActual !== destino && editando !== null) {
      limpiarFormulario();
    }
    mostrarSeccion(destino);
  });
}

// Al abrir la app: empieza en "Nuevo gasto"
mostrarSeccion("seccion-nuevo");
