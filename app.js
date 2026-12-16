// ============================================================
//  Mis Gastos - lógica principal
//  Guarda los gastos en el navegador (localStorage) y los muestra
//  en pantalla: total, resumen por categoría e historial.
// ============================================================

// ---------- Datos y configuración ----------

// Lista de categorías, cada una con su ícono y color (para las barras).
// Para agregar una categoría nueva, solo hay que sumar una línea acá.
const CATEGORIAS = {
  Comida:     { icono: "🍔", color: "#f97316" },
  Transporte: { icono: "🚌", color: "#3b82f6" },
  Estudio:    { icono: "📚", color: "#8b5cf6" },
  Servicios:  { icono: "💡", color: "#eab308" },
  Salud:      { icono: "💊", color: "#ef4444" },
  Ocio:       { icono: "🎮", color: "#ec4899" },
  Otros:      { icono: "📦", color: "#6b7280" }
};
// Nombre con el que se guardan los gastos en el navegador
const CLAVE = "gastos";

// Atajo: $("total") es lo mismo que document.getElementById("total")
const $ = (id) => document.getElementById(id);
// Formateador de dinero en pesos argentinos (ej.: $ 1.234,50)
const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });

let gastos = cargar(); // lista de todos los gastos
let editando = null;   // id del gasto que se está editando (null = ninguno)

// ---------- Almacenamiento ----------

// Revisa un gasto y lo deja "limpio". Si está roto (sin monto o sin fecha válida)
// devuelve null. Si la categoría no existe, lo pasa a "Otros".
// Se usa al cargar los datos y también al importar una copia de seguridad.
function limpiarGasto(g) {
  if (!g || typeof g !== "object") return null;
  const monto = Number(g.monto);
  if (!Number.isFinite(monto) || monto <= 0) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(g.fecha)) return null;
  return {
    id: Number.isFinite(Number(g.id)) ? Number(g.id) : Date.now() + Math.random(),
    monto: monto,
    categoria: CATEGORIAS[g.categoria] ? g.categoria : "Otros",
    descripcion: typeof g.descripcion === "string" ? g.descripcion.slice(0, 60) : "",
    fecha: g.fecha
  };
}

// Lee los gastos guardados en el navegador. Si no hay nada o hay un error,
// devuelve una lista vacía. Los gastos rotos se descartan.
function cargar() {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE)) || [];
    return lista.map(limpiarGasto).filter(Boolean);
  } catch {
    return [];
  }
}

// Guarda la lista de gastos en el navegador.
function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(gastos));
  } catch {
    alert("No se pudieron guardar los datos en este navegador.");
  }
}

// ---------- Fecha del dispositivo (AAAA-MM-DD, hora local) ----------

// Devuelve la fecha de hoy en formato "2026-12-12", usando el reloj del teléfono
function fechaHoy() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

// Convierte "2026-12-12" en "12/12/2026" para mostrarla
const fechaCorta = (f) => f.split("-").reverse().join("/");

// ---------- Pantalla: funciones de ayuda ----------

// Crea un elemento HTML (etiqueta) con texto y clase opcionales
function crear(etiqueta, texto, clase) {
  const el = document.createElement(etiqueta);
  if (texto) el.textContent = texto;
  if (clase) el.className = clase;
  return el;
}

// Devuelve solo los gastos del período elegido arriba (Hoy / Este mes / Todo)
function delPeriodo() {
  const periodo = $("periodo").value;
  const hoy = fechaHoy();
  if (periodo === "dia") return gastos.filter((g) => g.fecha === hoy);
  if (periodo === "mes") return gastos.filter((g) => g.fecha.slice(0, 7) === hoy.slice(0, 7));
  return gastos;
}

// Suma los montos de una lista de gastos
const sumar = (lista) => lista.reduce((acum, g) => acum + g.monto, 0);

// ---------- Pantalla: mostrar todo ----------

// Actualiza todo lo que se ve: total, resumen por categoría e historial.
// Se llama cada vez que cambia algo (nuevo gasto, borrar, cambiar período...).
function mostrar() {
  const visibles = delPeriodo();
  const total = sumar(visibles);
  $("total").textContent = pesos.format(total);
  mostrarResumen(visibles, total);
  mostrarHistorial(visibles);
}

// Sección "Por categoría": subtotal de cada categoría y una barra de color
// cuyo largo es proporcional al porcentaje que representa del total.
function mostrarResumen(visibles, total) {
  const resumen = $("resumen");
  resumen.replaceChildren(); // borra lo anterior para dibujar de nuevo

  for (const [nombre, datos] of Object.entries(CATEGORIAS)) {
    const subtotal = sumar(visibles.filter((g) => g.categoria === nombre));
    if (subtotal === 0) continue; // no muestra categorías sin gastos

    // Línea con el nombre de la categoría y su subtotal
    const fila = crear("div", "", "fila");
    fila.append(crear("span", `${datos.icono} ${nombre}`), crear("span", pesos.format(subtotal)));

    // Barra de color (ancho = porcentaje del total)
    const barra = crear("div", "", "barra");
    barra.style.width = `${(subtotal / total) * 100}%`;
    barra.style.background = datos.color;

    resumen.append(fila, barra);
  }

  if (total === 0) resumen.append(crear("p", "Sin gastos en este período.", "vacio"));
}

// Sección "Historial": lista de gastos (del más nuevo al más viejo),
// con filtro por categoría y botones de editar y borrar.
function mostrarHistorial(visibles) {
  const filtro = $("filtro").value;
  const lista = $("lista");
  lista.replaceChildren(); // borra lo anterior para dibujar de nuevo

  // Aplica el filtro de categoría y ordena por fecha (más reciente primero)
  const ordenados = visibles
    .filter((g) => !filtro || g.categoria === filtro)
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);

  for (const g of ordenados) {
    // Texto del gasto: descripción (o categoría) y debajo categoría · fecha
    const info = crear("div", "", "info");
    info.append(
      crear("span", `${CATEGORIAS[g.categoria].icono} ${g.descripcion || g.categoria}`),
      crear("small", `${g.categoria} · ${fechaCorta(g.fecha)}`)
    );

    // Botón para editar este gasto
    const editar = crear("button", "✏️");
    editar.setAttribute("aria-label", "Editar");
    editar.onclick = () => empezarEdicion(g);

    // Botón para borrar este gasto
    const borrar = crear("button", "🗑️");
    borrar.setAttribute("aria-label", "Borrar");
    borrar.onclick = () => eliminar(g.id);

    // Arma la fila completa: info | monto | editar | borrar
    const li = crear("li");
    li.append(info, crear("strong", pesos.format(g.monto)), editar, borrar);
    lista.append(li);
  }

  if (ordenados.length === 0) lista.append(crear("li", "No hay gastos para mostrar.", "vacio"));
}

// ---------- Aviso flotante ----------

let temporizadorAviso = null;
// Muestra un mensaje corto abajo (arriba del menú) durante 2 segundos
function avisar(texto) {
  $("aviso").textContent = texto;
  $("aviso").hidden = false;
  clearTimeout(temporizadorAviso); // si había otro aviso, lo reemplaza
  temporizadorAviso = setTimeout(() => { $("aviso").hidden = true; }, 2000);
}

// ---------- Acciones: formulario, editar y borrar ----------

// Deja el formulario vacío y en modo "Nuevo gasto", con la fecha de hoy
function limpiarFormulario() {
  editando = null;
  $("formulario").reset();
  $("fecha").value = fechaHoy();
  $("titulo-form").textContent = "Nuevo gasto";
  $("guardar").textContent = "Agregar";
  $("cancelar").hidden = true;
}

// Carga un gasto en el formulario para poder modificarlo
function empezarEdicion(g) {
  editando = g.id;
  $("monto").value = g.monto;
  $("categoria").value = g.categoria;
  $("descripcion").value = g.descripcion;
  $("fecha").value = g.fecha;
  $("titulo-form").textContent = "Editar gasto";
  $("guardar").textContent = "Guardar cambios";
  $("cancelar").hidden = false;
  mostrarSeccion("seccion-nuevo"); // cambia a la pestaña del formulario (está en menu.js)
}

// Borra un gasto (pidiendo confirmación antes)
function eliminar(id) {
  if (!confirm("¿Borrar este gasto?")) return;
  gastos = gastos.filter((g) => g.id !== id);
  if (editando === id) limpiarFormulario(); // si justo lo estaba editando, limpia el formulario
  guardar();
  mostrar();
}

// ---------- Eventos: qué pasa cuando el usuario toca algo ----------

// Al enviar el formulario: agrega un gasto nuevo o guarda los cambios del que se edita
$("formulario").addEventListener("submit", (e) => {
  e.preventDefault(); // evita que la página se recargue
  const gasto = {
    id: editando ?? Date.now(), // si es nuevo, el id es la hora actual (único)
    monto: Number($("monto").value),
    categoria: $("categoria").value,
    descripcion: $("descripcion").value.trim(),
    fecha: $("fecha").value
  };

  if (editando === null) gastos.push(gasto);                                   // nuevo
  else gastos = gastos.map((g) => (g.id === editando ? gasto : g));            // reemplaza el editado

  const eraEdicion = editando !== null;
  guardar();
  limpiarFormulario();
  mostrar();
  if (eraEdicion) {
    mostrarSeccion("seccion-historial"); // después de editar, vuelve a la lista
    avisar("✅ Cambios guardados");
  } else {
    avisar("✅ Gasto guardado");
  }
});

// Botón Cancelar: sale del modo edición
$("cancelar").addEventListener("click", limpiarFormulario);
// Al cambiar el período o el filtro de categoría, vuelve a dibujar la pantalla
$("periodo").addEventListener("change", mostrar);
$("filtro").addEventListener("change", mostrar);

// ---------- Inicio: se ejecuta una sola vez al abrir la app ----------

// Llena las listas desplegables de categorías (formulario y filtro)
for (const [nombre, datos] of Object.entries(CATEGORIAS)) {
  $("categoria").add(new Option(`${datos.icono} ${nombre}`, nombre));
  $("filtro").add(new Option(`${datos.icono} ${nombre}`, nombre));
}
// Escribe la fecha de hoy en el encabezado (ej.: "sábado, 12 de diciembre")
$("hoy").textContent = new Date().toLocaleDateString("es-AR", {
  weekday: "long", day: "numeric", month: "long"
});
limpiarFormulario();
mostrar();

// Registra el service worker (sw.js) para que la app funcione sin internet
// y se pueda instalar. Solo anda con https o localhost, no abriendo el archivo directo.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {
    // Si falla (por ejemplo, abierto con file://), la app sigue funcionando normal
  });
}
