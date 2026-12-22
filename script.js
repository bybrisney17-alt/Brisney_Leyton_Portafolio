/* =========================================================
   PORTAFOLIO BRISNEY LEYTON LOPEZ - Interactividad
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {

  /* ---------- 1. Menú para celular ---------- */
  const menuBoton = document.getElementById("menuBoton");
  const menu = document.getElementById("menu");
  const enlaces = document.querySelectorAll(".menu-enlace");

  function cerrarMenu() {
    menu.classList.remove("abierto");
    menuBoton.classList.remove("abierto");
    menuBoton.setAttribute("aria-expanded", "false");
  }

  menuBoton.addEventListener("click", () => {
    const abierto = menu.classList.toggle("abierto");
    menuBoton.classList.toggle("abierto", abierto);
    menuBoton.setAttribute("aria-expanded", String(abierto));
  });

  enlaces.forEach((enlace) => enlace.addEventListener("click", cerrarMenu));

  /* ---------- 2. Borde del menú al bajar ---------- */
  const encabezado = document.getElementById("encabezado");
  window.addEventListener("scroll", () => {
    encabezado.classList.toggle("con-borde", window.scrollY > 30);
  }, { passive: true });

  /* ---------- 3. Marcar la sección activa en el menú ---------- */
  // Las categorías de proyectos cuentan como "Proyectos"
  const secciones = document.querySelectorAll("main > section");
  const observadorMenu = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;
      let id = entrada.target.id;
      if (entrada.target.classList.contains("categoria")) id = "proyectos";
      enlaces.forEach((enlace) => {
        enlace.classList.toggle("activo", enlace.getAttribute("href") === "#" + id);
      });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });

  secciones.forEach((seccion) => observadorMenu.observe(seccion));

  /* ---------- 4. Aparición de elementos al hacer scroll ---------- */
  const elementosAnimados = document.querySelectorAll(".aparecer");
  const observadorAparecer = new IntersectionObserver((entradas, obs) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        entrada.target.classList.add("visible");
        obs.unobserve(entrada.target);
      }
    });
  }, { threshold: 0.12 });

  elementosAnimados.forEach((el) => observadorAparecer.observe(el));

  /* ---------- 5. Visor de imágenes (lightbox) ---------- */
  const visor = document.getElementById("visor");
  const visorImagen = document.getElementById("visorImagen");
  const visorTexto = document.getElementById("visorTexto");
  const btnCerrar = document.getElementById("visorCerrar");
  const btnAnterior = document.getElementById("visorAnterior");
  const btnSiguiente = document.getElementById("visorSiguiente");

  let grupoActual = [];   // imágenes de la galería abierta
  let indiceActual = 0;
  let ultimoFoco = null;

  function mostrarImagen(indice) {
    indiceActual = (indice + grupoActual.length) % grupoActual.length;
    const img = grupoActual[indiceActual];
    visorImagen.style.animation = "none";
    void visorImagen.offsetWidth; // reinicia la animación
    visorImagen.style.animation = "";
    visorImagen.src = img.src;
    visorImagen.alt = img.alt;
    visorTexto.textContent = img.alt + "  ·  " + (indiceActual + 1) + " / " + grupoActual.length;
  }

  function abrirVisor(galeria, indice) {
    grupoActual = Array.from(galeria.querySelectorAll("img"));
    ultimoFoco = document.activeElement;
    visor.hidden = false;
    document.body.style.overflow = "hidden";
    mostrarImagen(indice);
    btnCerrar.focus();
  }

  function cerrarVisor() {
    visor.hidden = true;
    document.body.style.overflow = "";
    if (ultimoFoco) ultimoFoco.focus();
  }

  document.querySelectorAll(".galeria").forEach((galeria) => {
    const piezas = galeria.querySelectorAll(".pieza");
    piezas.forEach((pieza, i) => {
      pieza.setAttribute("tabindex", "0");
      pieza.setAttribute("role", "button");
      pieza.setAttribute("aria-label", "Ampliar: " + pieza.querySelector("img").alt);
      pieza.addEventListener("click", () => abrirVisor(galeria, i));
      pieza.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          abrirVisor(galeria, i);
        }
      });
    });
  });

  btnCerrar.addEventListener("click", cerrarVisor);
  btnAnterior.addEventListener("click", () => mostrarImagen(indiceActual - 1));
  btnSiguiente.addEventListener("click", () => mostrarImagen(indiceActual + 1));

  // Cerrar al hacer clic en el fondo negro
  visor.addEventListener("click", (e) => {
    if (e.target === visor) cerrarVisor();
  });

  // Teclado: Esc, flecha izquierda y derecha
  document.addEventListener("keydown", (e) => {
    if (visor.hidden) return;
    if (e.key === "Escape") cerrarVisor();
    if (e.key === "ArrowLeft") mostrarImagen(indiceActual - 1);
    if (e.key === "ArrowRight") mostrarImagen(indiceActual + 1);
  });

  // Deslizar con el dedo en celular
  let inicioX = 0;
  visor.addEventListener("touchstart", (e) => { inicioX = e.touches[0].clientX; }, { passive: true });
  visor.addEventListener("touchend", (e) => {
    const diferencia = e.changedTouches[0].clientX - inicioX;
    if (Math.abs(diferencia) > 50) mostrarImagen(indiceActual + (diferencia < 0 ? 1 : -1));
  });

  /* ---------- 6. Año actual en el pie de página ---------- */
  document.getElementById("anio").textContent = new Date().getFullYear();
});
