document.addEventListener("DOMContentLoaded", () => {
  const menuBoton = document.getElementById("menuBoton");
  const menu = document.getElementById("menu");
  const enlacesMenu = menu.querySelectorAll("a");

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

  enlacesMenu.forEach((enlace) => enlace.addEventListener("click", cerrarMenu));

  const encabezado = document.getElementById("encabezado");
  window.addEventListener("scroll", () => {
    encabezado.classList.toggle("con-borde", window.scrollY > 30);
  }, { passive: true });

  const laminas = document.querySelectorAll(".paginas > section, .paginas > footer");
  let seccionActual = "inicio";
  const seccionDeLamina = new Map();
  laminas.forEach((lamina) => {
    if (lamina.id && menu.querySelector('a[href="#' + lamina.id + '"]')) seccionActual = lamina.id;
    seccionDeLamina.set(lamina, seccionActual);
  });

  const observadorMenu = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;
      const id = seccionDeLamina.get(entrada.target);
      enlacesMenu.forEach((enlace) => {
        enlace.classList.toggle("activo", enlace.getAttribute("href") === "#" + id);
      });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });

  laminas.forEach((lamina) => observadorMenu.observe(lamina));

  const animables = document.querySelectorAll(
    ".lamina .p:not(.deco):not(.marco):not(.banda)"
  );
  const observadorAparecer = new IntersectionObserver((entradas, obs) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        entrada.target.classList.add("visible");
        obs.unobserve(entrada.target);
      }
    });
  }, { threshold: 0.1 });

  animables.forEach((el) => {
    el.classList.add("aparecer");
    observadorAparecer.observe(el);
  });

  const visor = document.getElementById("visor");
  const visorImagen = document.getElementById("visorImagen");
  const visorTexto = document.getElementById("visorTexto");
  const btnCerrar = document.getElementById("visorCerrar");
  const btnAnterior = document.getElementById("visorAnterior");
  const btnSiguiente = document.getElementById("visorSiguiente");

  let grupoActual = [];
  let indiceActual = 0;
  let ultimoFoco = null;

  function imagenesDelGrupo(nombre) {
    return Array.from(document.querySelectorAll('[data-grupo="' + nombre + '"]'))
      .map((el) => (el.tagName === "IMG" ? el : el.querySelector("img")));
  }

  function mostrarImagen(indice) {
    indiceActual = (indice + grupoActual.length) % grupoActual.length;
    const img = grupoActual[indiceActual];
    visorImagen.style.animation = "none";
    void visorImagen.offsetWidth;
    visorImagen.style.animation = "";
    visorImagen.src = img.currentSrc || img.src;
    visorImagen.alt = img.alt;
    visorTexto.textContent = img.alt + "  ·  " + (indiceActual + 1) + " / " + grupoActual.length;
    reiniciarZoom();
  }

  function abrirVisor(nombreGrupo, img) {
    grupoActual = imagenesDelGrupo(nombreGrupo);
    ultimoFoco = document.activeElement;
    visor.hidden = false;
    document.body.style.overflow = "hidden";
    mostrarImagen(img ? Math.max(0, grupoActual.indexOf(img)) : 0);
    btnCerrar.focus();
  }

  function cerrarVisor() {
    reiniciarZoom();
    visor.hidden = true;
    document.body.style.overflow = "";
    if (ultimoFoco) ultimoFoco.focus();
  }

  document.querySelectorAll(".pieza").forEach((pieza) => {
    const img = pieza.querySelector("img");

    const abrir = pieza.dataset.abre
      ? () => abrirVisor(pieza.dataset.abre, null)
      : () => abrirVisor(pieza.dataset.grupo, img);
    pieza.setAttribute("tabindex", "0");
    pieza.setAttribute("role", "button");
    pieza.setAttribute("aria-label", "Ampliar: " + img.alt);
    pieza.addEventListener("click", abrir);
    pieza.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); }
    });
  });

  btnCerrar.addEventListener("click", cerrarVisor);
  btnAnterior.addEventListener("click", () => mostrarImagen(indiceActual - 1));
  btnSiguiente.addEventListener("click", () => mostrarImagen(indiceActual + 1));
  visor.addEventListener("click", (e) => { if (e.target === visor) cerrarVisor(); });

  const ZOOM_MIN = 1;
  const ZOOM_MAX = 5;
  const btnZoomMas = document.getElementById("zoomMas");
  const btnZoomMenos = document.getElementById("zoomMenos");
  let escala = 1, moverX = 0, moverY = 0;
  const punteros = new Map();
  let distanciaInicial = 0, escalaInicial = 1;
  let ultimoToque = 0, huboGesto = false;

  function limitarMovimiento() {
    const ancho = visorImagen.offsetWidth, alto = visorImagen.offsetHeight;
    const maxX = Math.max(0, (ancho * escala - ancho) / 2 + 40);
    const maxY = Math.max(0, (alto * escala - alto) / 2 + 40);
    moverX = Math.min(maxX, Math.max(-maxX, moverX));
    moverY = Math.min(maxY, Math.max(-maxY, moverY));
  }

  function pintarZoom(suave) {
    if (escala <= 1.001) { escala = 1; moverX = 0; moverY = 0; }
    limitarMovimiento();
    visorImagen.style.transition = suave ? "transform 0.25s ease" : "none";
    visorImagen.style.transform = `translate(${moverX}px, ${moverY}px) scale(${escala})`;
    visor.classList.toggle("con-zoom", escala > 1);
    btnZoomMenos.disabled = escala <= ZOOM_MIN;
    btnZoomMas.disabled = escala >= ZOOM_MAX;
  }

  function reiniciarZoom() {
    escala = 1; moverX = 0; moverY = 0;
    punteros.clear();
    pintarZoom(false);
  }

  function zoomEn(nuevaEscala, x, y, suave) {
    nuevaEscala = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, nuevaEscala));
    const caja = visorImagen.getBoundingClientRect();
    const centroX = caja.left + caja.width / 2 - moverX;
    const centroY = caja.top + caja.height / 2 - moverY;
    const relX = x - centroX, relY = y - centroY;
    moverX = relX - (relX - moverX) * (nuevaEscala / escala);
    moverY = relY - (relY - moverY) * (nuevaEscala / escala);
    escala = nuevaEscala;
    pintarZoom(suave);
  }

  function zoomAlCentro(factor) {
    const caja = visorImagen.getBoundingClientRect();
    zoomEn(escala * factor, caja.left + caja.width / 2, caja.top + caja.height / 2, true);
  }

  btnZoomMas.addEventListener("click", () => zoomAlCentro(1.5));
  btnZoomMenos.addEventListener("click", () => zoomAlCentro(1 / 1.5));

  visorImagen.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoomEn(escala * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX, e.clientY, false);
  }, { passive: false });

  function alternarZoom(x, y) {
    if (escala > 1) { escala = 1; pintarZoom(true); }
    else zoomEn(2.5, x, y, true);
  }
  visorImagen.addEventListener("dblclick", (e) => { e.preventDefault(); alternarZoom(e.clientX, e.clientY); });

  visorImagen.addEventListener("pointerdown", (e) => {
    visorImagen.setPointerCapture(e.pointerId);
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punteros.size === 2) {
      const [a, b] = [...punteros.values()];
      distanciaInicial = Math.hypot(a.x - b.x, a.y - b.y);
      escalaInicial = escala;
      huboGesto = true;
    }
  });

  visorImagen.addEventListener("pointermove", (e) => {
    if (!punteros.has(e.pointerId)) return;
    const anterior = punteros.get(e.pointerId);
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (punteros.size === 2) {
      const [a, b] = [...punteros.values()];
      const distancia = Math.hypot(a.x - b.x, a.y - b.y);
      zoomEn(escalaInicial * (distancia / distanciaInicial), (a.x + b.x) / 2, (a.y + b.y) / 2, false);
    } else if (escala > 1) {
      moverX += e.clientX - anterior.x;
      moverY += e.clientY - anterior.y;
      pintarZoom(false);
      huboGesto = true;
    }
  });

  function soltarPuntero(e) {
    punteros.delete(e.pointerId);
    if (e.pointerType === "touch" && punteros.size === 0 && !huboGesto) {
      const ahora = Date.now();
      if (ahora - ultimoToque < 300) { alternarZoom(e.clientX, e.clientY); ultimoToque = 0; }
      else ultimoToque = ahora;
    }
    if (punteros.size === 0) setTimeout(() => { huboGesto = false; }, 50);
  }
  visorImagen.addEventListener("pointerup", soltarPuntero);
  visorImagen.addEventListener("pointercancel", soltarPuntero);

  let inicioX = 0, variosDedos = false;
  visor.addEventListener("touchstart", (e) => {
    inicioX = e.touches[0].clientX;
    variosDedos = e.touches.length > 1;
  }, { passive: true });
  visor.addEventListener("touchend", (e) => {
    if (escala > 1 || variosDedos || huboGesto || e.touches.length > 0) return;
    const diferencia = e.changedTouches[0].clientX - inicioX;
    if (Math.abs(diferencia) > 50) mostrarImagen(indiceActual + (diferencia < 0 ? 1 : -1));
  });

  let ventanaAbierta = null;
  let botonQueAbrio = null;
  const reproductor = document.getElementById("reproductor");
  const opcionesVideo = document.querySelectorAll(".video-opcion");

  function elegirVideo(opcion, reproducir) {
    opcionesVideo.forEach((o) => o.classList.toggle("activo", o === opcion));
    reproductor.poster = opcion.dataset.poster;
    reproductor.src = opcion.dataset.src;
    if (reproducir) reproductor.play().catch(() => {});
  }

  function abrirVentana(id, boton) {
    ventanaAbierta = document.getElementById(id);
    botonQueAbrio = boton;
    ventanaAbierta.hidden = false;
    document.body.style.overflow = "hidden";
    ventanaAbierta.querySelector(".ventana-cerrar").focus();
    if (id === "ventanaVideos" && !reproductor.getAttribute("src")) elegirVideo(opcionesVideo[0]);

    const pdf = ventanaAbierta.querySelector("iframe[data-src]");
    if (pdf && !pdf.getAttribute("src")) pdf.src = pdf.dataset.src;
  }

  function cerrarVentana() {
    if (!ventanaAbierta) return;
    ventanaAbierta.querySelectorAll("video").forEach((v) => v.pause());
    ventanaAbierta.hidden = true;
    ventanaAbierta = null;
    document.body.style.overflow = "";
    if (botonQueAbrio) botonQueAbrio.focus();
  }

  document.querySelectorAll("[data-ventana]").forEach((boton) => {
    boton.addEventListener("click", () => abrirVentana(boton.dataset.ventana, boton));
  });

  document.querySelectorAll(".ventana").forEach((ventana) => {
    ventana.querySelector(".ventana-cerrar").addEventListener("click", cerrarVentana);
    ventana.addEventListener("click", (e) => { if (e.target === ventana) cerrarVentana(); });
  });

  opcionesVideo.forEach((opcion) => {
    opcion.addEventListener("click", () => elegirVideo(opcion, true));
  });

  const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const temaBoton = document.getElementById("temaBoton");

  function actualizarBotonTema() {
    const oscuro = document.documentElement.dataset.tema === "oscuro";
    temaBoton.setAttribute("aria-pressed", String(oscuro));
    temaBoton.setAttribute("aria-label", oscuro ? "Activar modo claro" : "Activar modo oscuro");
  }

  function aplicarTema(oscuro) {
    if (oscuro) document.documentElement.dataset.tema = "oscuro";
    else delete document.documentElement.dataset.tema;
    try { localStorage.setItem("tema", oscuro ? "oscuro" : "claro"); } catch (e) {}
    actualizarBotonTema();
  }

  temaBoton.addEventListener("click", () => {
    const oscuro = document.documentElement.dataset.tema !== "oscuro";

    temaBoton.classList.remove("girando");
    void temaBoton.offsetWidth;
    temaBoton.classList.add("girando");

    if (reducirMovimiento) { aplicarTema(oscuro); return; }

    if (document.startViewTransition) {
      document.startViewTransition(() => aplicarTema(oscuro));
    } else {
      document.documentElement.classList.add("cambiando-tema");
      aplicarTema(oscuro);
      setTimeout(() => document.documentElement.classList.remove("cambiando-tema"), 600);
    }
  });

  actualizarBotonTema();

  const azar = (min, max) => min + Math.random() * (max - min);

  function ubicarEstrella(estrella) {
    const tamano = azar(14, 64);
    estrella.style.width = tamano + "px";
    estrella.style.height = tamano + "px";
    estrella.style.left = azar(2, 96) + "%";
    estrella.style.top = azar(4, 94) + "%";
  }

  function crearEstrellas(seccion, cantidad) {
    for (let i = 0; i < cantidad; i++) {
      const estrella = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      estrella.setAttribute("class", "estrella-aleatoria");
      estrella.setAttribute("aria-hidden", "true");
      const uso = document.createElementNS("http://www.w3.org/2000/svg", "use");
      uso.setAttribute("href", "#destello");
      estrella.appendChild(uso);
      ubicarEstrella(estrella);
      estrella.style.animationDuration = azar(3.5, 7) + "s";
      estrella.style.animationDelay = "-" + azar(0, 6) + "s";

      estrella.addEventListener("animationiteration", () => ubicarEstrella(estrella));
      seccion.prepend(estrella);
    }
  }

  const enCelular = window.matchMedia("(max-width: 800px)").matches;
  document.querySelectorAll(".paginas > section, .paginas > footer").forEach((seccion) => {
    if (seccion.classList.contains("lamina-manual")) return;
    let cantidad = seccion.classList.contains("portada") ? 7 : 4;
    if (enCelular) cantidad = Math.ceil(cantidad / 2);
    crearEstrellas(seccion, cantidad);
  });

  const CORREO = "bybrisney17@gmail.com";
  const FORMULARIO_GOOGLE = {
    envio: "https://docs.google.com/forms/d/e/1FAIpQLSdd8bQXahp-3kw8c5aGch20leVOwVzdMTITiXL8KcQ8Klx13w/formResponse",
    nombre: "entry.1974048162",
    correo: "entry.1057115389",
    mensaje: "entry.1811610388"
  };

  const aviso = document.getElementById("contactoAviso");
  function mostrarAviso(texto, tipo) {
    aviso.textContent = texto;
    aviso.className = "contacto-aviso " + (tipo || "");
  }

  const enlaceGmail = (asunto, cuerpo) =>
    "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(CORREO) +
    "&su=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(cuerpo);

  function abrirCorreo(asunto, cuerpo) {
    const pestana = window.open(enlaceGmail(asunto, cuerpo), "_blank");
    if (pestana) pestana.opener = null;
    else window.location.href = "mailto:" + CORREO + "?subject=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(cuerpo);
  }

  document.getElementById("redCorreo").href = enlaceGmail(
    "Hola Brisney, quiero crear algo contigo",
    "¡Hola, Brisney!\n\n" +
    "Vi tu portafolio y me encantó tu forma de crear. " +
    "Tengo una idea que me gustaría que tomara forma contigo:\n\n" +
    "[Escribe aquí tu idea]\n\n" +
    "Quedo atento(a) a tu respuesta. ¡Gracias!"
  );

  document.getElementById("formContacto").addEventListener("submit", async (e) => {
    e.preventDefault();
    const formulario = e.target;
    const nombre = formulario.nombre.value.trim();
    const correo = formulario.correo.value.trim();
    const mensaje = formulario.mensaje.value.trim();

    formulario.querySelectorAll(".campo").forEach((c) => c.classList.remove("con-error"));
    const marcar = (campo) => formulario[campo].closest(".campo").classList.add("con-error");

    if (!nombre) { marcar("nombre"); return mostrarAviso("Escribe tu nombre.", "error"); }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) { marcar("correo"); return mostrarAviso("Revisa tu correo, parece que no está completo.", "error"); }
    if (!mensaje) { marcar("mensaje"); return mostrarAviso("Cuéntame un poco de tu idea.", "error"); }
    if (formulario.botcheck.checked) return;

    const boton = formulario.querySelector(".contacto-enviar");
    boton.disabled = true;
    mostrarAviso("Enviando tu mensaje…", "");

    const envio = new URLSearchParams();
    envio.append(FORMULARIO_GOOGLE.nombre, nombre);
    envio.append(FORMULARIO_GOOGLE.correo, correo);
    envio.append(FORMULARIO_GOOGLE.mensaje, mensaje);

    try {
      await fetch(FORMULARIO_GOOGLE.envio, { method: "POST", mode: "no-cors", body: envio });
      mostrarAviso("¡Gracias, " + nombre + "! Tu mensaje llegó a Brisney. Te responderá muy pronto.", "ok");
      formulario.reset();
    } catch (error) {
      mostrarAviso("No se pudo enviar (revisa tu conexión a internet). Abrimos Gmail con tu mensaje listo.", "error");
      abrirCorreo("Nueva idea para crear juntos – " + nombre,
        "¡Hola, Brisney!\n\n" +
        "Te escribo desde tu portafolio porque tengo una idea que quiero que tome forma:\n\n" +
        mensaje + "\n\n" +
        "Mis datos para que me respondas:\n" +
        "• Nombre: " + nombre + "\n" +
        "• Correo: " + correo + "\n\n" +
        "¡Gracias por leerme!");
    } finally {
      boton.disabled = false;
    }
  });

  document.getElementById("anio").textContent = new Date().getFullYear();

  document.addEventListener("keydown", (e) => {
    if (!visor.hidden) {
      if (e.key === "Escape") cerrarVisor();
      if (e.key === "ArrowLeft") mostrarImagen(indiceActual - 1);
      if (e.key === "ArrowRight") mostrarImagen(indiceActual + 1);
      if (e.key === "+" || e.key === "=") zoomAlCentro(1.5);
      if (e.key === "-") zoomAlCentro(1 / 1.5);
      if (e.key === "0") { escala = 1; pintarZoom(true); }
    } else if (ventanaAbierta && e.key === "Escape") {
      cerrarVentana();
    } else if (menu.classList.contains("abierto") && e.key === "Escape") {
      cerrarMenu();
    }
  });
});
