// ============================================================
//  Copia de seguridad: exportar e importar los gastos (archivo .json)
//  Reutiliza de app.js: gastos, guardar, mostrar, limpiarGasto, fechaHoy, $
//  (por eso se carga después de app.js)
// ============================================================

// Muestra un mensaje debajo de los botones de la copia de seguridad
function avisoRespaldo(texto) {
  $("aviso-respaldo").textContent = texto;
}

// ---------- EXPORTAR ----------
// Arma un archivo con todos los gastos y hace que el navegador lo descargue.
function exportarCopia() {
  if (gastos.length === 0) {
    alert("Todavía no hay gastos para guardar.");
    return;
  }

  // Contenido del archivo: un número de versión (por si el formato cambia
  // en el futuro), la fecha de la copia y la lista de gastos
  const datos = { version: 1, fecha: fechaHoy(), gastos: gastos };

  // Blob = "archivo en memoria". JSON.stringify convierte los datos a texto.
  const archivo = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });

  // Truco para descargar: crea un enlace invisible con el atributo "download",
  // lo toca por código y después lo elimina
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = `mis-gastos-${fechaHoy()}.json`;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(enlace.href);

  avisoRespaldo(`Copia guardada: ${gastos.length} gastos.`);
}

// ---------- IMPORTAR ----------
// Lee el archivo elegido, valida cada gasto y lo suma (o reemplaza) a la lista.
function importarArchivo(archivo) {
  const lector = new FileReader();

  lector.onload = () => {
    let lista;
    try {
      const datos = JSON.parse(lector.result);
      // Acepta el formato { gastos: [...] } o directamente una lista [...]
      lista = Array.isArray(datos) ? datos : datos.gastos;
      if (!Array.isArray(lista)) throw new Error("formato");
    } catch {
      alert("El archivo no es una copia válida de Mis Gastos.");
      return;
    }

    // Se queda solo con los gastos válidos y cuenta los descartados
    const validos = lista.map(limpiarGasto).filter(Boolean);
    const descartados = lista.length - validos.length;
    if (validos.length === 0) {
      alert("El archivo no tiene gastos válidos.");
      return;
    }

    if ($("modo-importar").value === "reemplazar") {
      if (!confirm(`Se van a borrar tus ${gastos.length} gastos actuales y reemplazarlos por ${validos.length}. ¿Seguir?`)) return;
      gastos = validos;
      avisoRespaldo(`Importados ${validos.length} gastos (se reemplazaron los anteriores).`);
    } else {
      // Combinar: agrega solo los que no existen ya (se comparan por id)
      const ids = new Set(gastos.map((g) => g.id));
      const nuevos = validos.filter((g) => !ids.has(g.id));
      gastos = gastos.concat(nuevos);
      avisoRespaldo(`Importados ${nuevos.length} gastos nuevos (${validos.length - nuevos.length} ya estaban).`);
    }
    if (descartados > 0) avisoRespaldo($("aviso-respaldo").textContent + ` ${descartados} descartados por estar incompletos.`);

    guardar();
    mostrar();
  };

  lector.readAsText(archivo);
}

// ---------- Eventos ----------
$("exportar").addEventListener("click", exportarCopia);
// El botón "Importar copia" abre el selector de archivos (que está oculto)
$("importar").addEventListener("click", () => $("archivo").click());
$("archivo").addEventListener("change", (e) => {
  if (e.target.files[0]) importarArchivo(e.target.files[0]);
  e.target.value = ""; // permite elegir el mismo archivo otra vez
});
