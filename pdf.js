// ============================================================
//  Exportar a PDF (por día o por semana)
//  Usa la librería jsPDF (archivo jspdf.umd.min.js, incluido en la carpeta,
//  así que funciona sin internet).
//  Reutiliza de app.js: gastos, CATEGORIAS, pesos, fechaHoy, fechaCorta, sumar
// ============================================================

const NOMBRES_DIA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

// Convierte "2026-12-12" en un objeto Date (hora local)
function textoAFecha(texto) {
  const [anio, mes, dia] = texto.split("-").map(Number);
  return new Date(anio, mes - 1, dia);
}

// Convierte un Date en "AAAA-MM-DD"
function fechaATexto(d) {
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

// Devuelve { desde, hasta } (textos AAAA-MM-DD) según el tipo y la fecha elegida.
// - "dia": desde y hasta son el mismo día
// - "semana": de lunes a domingo de la semana que contiene esa fecha
function calcularRango(tipo, fechaElegida) {
  if (tipo === "dia") return { desde: fechaElegida, hasta: fechaElegida };

  const d = textoAFecha(fechaElegida);
  const diasDesdeLunes = (d.getDay() + 6) % 7; // lunes = 0 ... domingo = 6
  const lunes = new Date(d.getFullYear(), d.getMonth(), d.getDate() - diasDesdeLunes);
  const domingo = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + 6);
  return { desde: fechaATexto(lunes), hasta: fechaATexto(domingo) };
}

// jsPDF no soporta emojis ni espacios especiales: dejamos el texto "limpio"
function paraPdf(texto) {
  return String(texto).replace(/ /g, " ");
}

function generarPDF() {
  if (!window.jspdf) {
    alert("No se pudo cargar la librería de PDF (jspdf.umd.min.js).");
    return;
  }

  const tipo = $("pdf-tipo").value;          // "dia" o "semana"
  const fechaElegida = $("pdf-fecha").value; // AAAA-MM-DD
  if (!fechaElegida) {
    alert("Elegí una fecha.");
    return;
  }

  const { desde, hasta } = calcularRango(tipo, fechaElegida);
  const lista = gastos
    .filter((g) => g.fecha >= desde && g.fecha <= hasta)
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id);

  if (lista.length === 0) {
    alert("No hay gastos en ese período.");
    return;
  }

  const total = sumar(lista);
  const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
  const ANCHO = 210;
  const MARGEN = 15;
  const DERECHA = ANCHO - MARGEN;
  let y = 0;

  // Si no entra más contenido en la hoja, pasa a una página nueva
  function asegurarEspacio(alto) {
    if (y + alto > 280) {
      doc.addPage();
      y = 20;
    }
  }

  function titulo(texto) {
    asegurarEspacio(14);
    y += 4;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(15, 118, 110);
    doc.text(texto, MARGEN, y);
    y += 2;
    doc.setDrawColor(15, 118, 110);
    doc.line(MARGEN, y, DERECHA, y);
    y += 6;
  }

  function fila(izquierda, derecha, negrita) {
    asegurarEspacio(7);
    doc.setFont("helvetica", negrita ? "bold" : "normal");
    doc.setFontSize(11);
    doc.setTextColor(31, 41, 55);
    doc.text(paraPdf(izquierda), MARGEN, y);
    doc.text(paraPdf(derecha), DERECHA, y, { align: "right" });
    y += 6.5;
  }

  // ----- Encabezado -----
  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, ANCHO, 32, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("Mis Gastos", MARGEN, 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);

  let subtitulo;
  if (tipo === "dia") {
    const d = textoAFecha(desde);
    subtitulo = `Gastos del día: ${NOMBRES_DIA[d.getDay()]} ${fechaCorta(desde)}`;
  } else {
    subtitulo = `Gastos de la semana: ${fechaCorta(desde)} al ${fechaCorta(hasta)}`;
  }
  doc.text(subtitulo, MARGEN, 24);
  y = 32;

  // ----- Total -----
  y += 12;
  doc.setTextColor(31, 41, 55);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("TOTAL GASTADO", MARGEN, y);
  y += 10;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.setTextColor(15, 118, 110);
  doc.text(paraPdf(pesos.format(total)), MARGEN, y);
  y += 4;

  // ----- Por categoría -----
  titulo("Por categoría");
  for (const nombre of Object.keys(CATEGORIAS)) {
    const subtotal = sumar(lista.filter((g) => g.categoria === nombre));
    if (subtotal === 0) continue;
    const porcentaje = Math.round((subtotal / total) * 100);
    fila(`${nombre} (${porcentaje}%)`, pesos.format(subtotal));
  }

  // ----- Por día (solo en el reporte semanal) -----
  if (tipo === "semana") {
    titulo("Por día");
    const inicio = textoAFecha(desde);
    for (let i = 0; i < 7; i++) {
      const d = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
      const texto = fechaATexto(d);
      const subtotal = sumar(lista.filter((g) => g.fecha === texto));
      const nombreDia = NOMBRES_DIA[d.getDay()];
      fila(
        `${nombreDia.charAt(0).toUpperCase() + nombreDia.slice(1)} ${fechaCorta(texto)}`,
        subtotal > 0 ? pesos.format(subtotal) : "-"
      );
    }
  }

  // ----- Detalle -----
  titulo("Detalle de gastos");
  for (const g of lista) {
    const detalle = `${fechaCorta(g.fecha)}  ·  ${g.categoria}${g.descripcion ? "  ·  " + g.descripcion : ""}`;
    // Si el texto es muy largo, lo corta para que no pise el monto
    const recortado = doc.splitTextToSize(paraPdf(detalle), DERECHA - MARGEN - 40)[0];
    fila(recortado, pesos.format(g.monto));
  }

  // ----- Total final -----
  asegurarEspacio(14);
  y += 2;
  doc.setDrawColor(31, 41, 55);
  doc.line(MARGEN, y, DERECHA, y);
  y += 7;
  fila("TOTAL", pesos.format(total), true);

  // ----- Pie de página con número de hoja -----
  const hojas = doc.getNumberOfPages();
  for (let i = 1; i <= hojas; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(107, 114, 128);
    doc.text(`Generado el ${fechaCorta(fechaHoy())}`, MARGEN, 290);
    doc.text(`Página ${i} de ${hojas}`, DERECHA, 290, { align: "right" });
  }

  const nombreArchivo = tipo === "dia" ? `gastos-dia-${desde}.pdf` : `gastos-semana-${desde}_a_${hasta}.pdf`;
  doc.save(nombreArchivo);
}

// ---------- Inicio ----------
$("pdf-fecha").value = fechaHoy();
$("pdf-boton").addEventListener("click", generarPDF);
