(() => {
  "use strict";

  const STORAGE_KEY = "tessera.cards.v1";
  const brandSlugs = {
    amazon: "amazon", ikea: "ikea", esselunga: "esselunga", coop: "coop",
    conad: "conad", carrefour: "carrefour", lidl: "lidl", decathlon: "decathlon",
    nike: "nike", adidas: "adidas", sephora: "sephora", zara: "zara",
    "h&m": "hm", mediaworld: "mediaworld", unieuro: "unieuro",
    trenitalia: "trenitalia", italo: "italo", booking: "bookingdotcom",
    "booking.com": "bookingdotcom", ryanair: "ryanair", netflix: "netflix"
  };
  const brandColors = {
    ikea: "#0051ba", esselunga: "#d51f32", coop: "#d52332", conad: "#df1d37",
    carrefour: "#164194", lidl: "#0050aa", decathlon: "#0875bc", nike: "#171717",
    adidas: "#171717", sephora: "#171717", zara: "#171717", trenitalia: "#159447",
    italo: "#b1192b", amazon: "#232f3e", netflix: "#e50914"
  };
  const $ = (selector) => document.querySelector(selector);
  const grid = $("#cards-grid");
  const empty = $("#empty-state");
  const noResults = $("#no-results");
  const dialog = $("#card-dialog");
  const form = $("#card-form");
  let cards = loadCards();
  let activeFilter = "Tutte";
  let activeCardId = null;
  let cameraStream = null;
  let toastTimer;
  let installPrompt = null;

  function loadCards() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved.filter(isCard) : [];
    } catch (error) {
      console.error("Impossibile leggere le carte salvate.", error);
      return [];
    }
  }

  function isCard(card) {
    return card && typeof card.id === "string" && typeof card.name === "string" &&
      typeof card.code === "string" && (card.format === "barcode" || card.format === "qr");
  }

  function saveCards() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
    } catch (error) {
      console.error("Impossibile salvare le carte.", error);
      showToast("Non è stato possibile salvare: spazio locale non disponibile.");
      return false;
    }
    return true;
  }

  function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
  }

  function logoUrl(card) {
    if (card.logo) return card.logo;
    const key = card.name.trim().toLowerCase();
    const slug = brandSlugs[key];
    return slug ? `https://cdn.simpleicons.org/${slug}/${(brandColors[key] || "#587462").replace("#", "")}` : "";
  }

  function createLogo(card, className) {
    const holder = document.createElement("div");
    holder.className = className;
    const source = logoUrl(card);
    if (source) {
      const image = document.createElement("img");
      image.src = source;
      image.alt = `${card.name} logo`;
      image.referrerPolicy = "no-referrer";
      image.addEventListener("error", () => {
        holder.textContent = initials(card.name);
      }, { once: true });
      holder.append(image);
    } else {
      holder.textContent = initials(card.name);
    }
    return holder;
  }

  function render() {
    const query = $("#search-input").value.trim().toLocaleLowerCase("it");
    const visible = cards.filter((card) => {
      const matchesFilter = activeFilter === "Tutte" || card.category === activeFilter;
      const matchesQuery = `${card.name} ${card.category}`.toLocaleLowerCase("it").includes(query);
      return matchesFilter && matchesQuery;
    });
    grid.replaceChildren();
    visible.forEach((card) => {
      const item = document.createElement("article");
      item.className = "loyalty-card";
      item.tabIndex = 0;
      item.setAttribute("role", "button");
      item.setAttribute("aria-label", `Apri la carta ${card.name}`);
      item.append(createLogo(card, "loyalty-logo"));
      const top = document.createElement("div");
      top.className = "loyalty-card-top";
      top.append(item.firstChild);
      const kind = document.createElement("span");
      kind.className = "card-kind";
      kind.textContent = card.format === "qr" ? "QR CODE" : "CODICE A BARRE";
      top.append(kind);
      const title = document.createElement("h3");
      title.textContent = card.name;
      const category = document.createElement("p");
      category.textContent = card.category;
      const arrow = document.createElement("span");
      arrow.className = "card-open";
      arrow.textContent = "↗";
      item.append(top, title, category, arrow);
      item.addEventListener("click", () => openCard(card.id));
      item.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openCard(card.id);
        }
      });
      grid.append(item);
    });
    $("#card-total").textContent = `(${cards.length})`;
    $("#all-count").textContent = cards.length;
    empty.hidden = cards.length !== 0;
    noResults.hidden = cards.length === 0 || visible.length !== 0;
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2600);
  }

  function openCard(id) {
    const card = cards.find((entry) => entry.id === id);
    if (!card) return;
    activeCardId = card.id;
    $("#detail-title").textContent = card.name;
    $("#detail-category").textContent = card.category;
    $("#detail-code").textContent = card.code;
    const logoHolder = createLogo(card, "detail-brand");
    $("#detail-brand").replaceWith(logoHolder);
    logoHolder.id = "detail-brand";
    $("#barcode-display").replaceChildren();
    $("#qr-display").replaceChildren();
    $("#barcode-display").style.display = card.format === "barcode" ? "block" : "none";
    $("#qr-display").style.display = card.format === "qr" ? "block" : "none";
    if (card.format === "barcode") {
      if (window.JsBarcode) {
        try {
          window.JsBarcode("#barcode-display", card.code, { format: "CODE128", displayValue: false, height: 82, margin: 0, width: 1.6, lineColor: "#263a32" });
        } catch (error) {
          $("#barcode-display").style.display = "none";
          $("#detail-code").textContent = `${card.code} · Codice non compatibile con CODE128`;
        }
      } else {
        $("#barcode-display").style.display = "none";
        $("#detail-code").textContent = `${card.code} · Libreria barcode non disponibile`;
      }
    } else if (window.QRCode) {
      new window.QRCode($("#qr-display"), { text: card.code, width: 150, height: 150, colorDark: "#263a32", colorLight: "#ffffff", correctLevel: window.QRCode.CorrectLevel.M });
    } else {
      $("#qr-display").textContent = "Libreria QR non disponibile";
    }
    $("#detail-dialog").showModal();
  }

  function openAddDialog() {
    form.reset();
    $("#scan-message").textContent = "";
    $("#camera-view").hidden = true;
    $("#start-scan").hidden = false;
    dialog.showModal();
  }

  async function stopCamera() {
    if (cameraStream) cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
    $("#camera-view").hidden = true;
    $("#start-scan").hidden = false;
  }

  async function startCamera() {
    const message = $("#scan-message");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !("BarcodeDetector" in window)) {
      message.textContent = "La scansione non è supportata da questo browser. Inserisci il codice manualmente.";
      return;
    }
    try {
      const detector = new window.BarcodeDetector({ formats: ["code_128", "ean_13", "ean_8", "qr_code", "upc_a", "upc_e", "code_39", "itf"] });
      cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      const video = $("#camera-video");
      video.srcObject = cameraStream;
      $("#camera-view").hidden = false;
      $("#start-scan").hidden = true;
      message.textContent = "Inquadra il codice. La scansione parte automaticamente.";
      const scan = async () => {
        if (!cameraStream) return;
        if (video.readyState >= 2) {
          try {
            const detected = await detector.detect(video);
            if (detected.length > 0) {
              const result = detected[0];
              $("#card-code").value = result.rawValue;
              $("#card-format").value = result.format === "qr_code" ? "qr" : "barcode";
              message.textContent = "Codice acquisito. Completa il nome e salva la tessera.";
              await stopCamera();
              return;
            }
          } catch (error) {
            console.error("Errore durante la lettura del codice.", error);
          }
        }
        requestAnimationFrame(scan);
      };
      video.addEventListener("loadeddata", () => requestAnimationFrame(scan), { once: true });
    } catch (error) {
      console.error("Impossibile avviare la fotocamera.", error);
      message.textContent = error.name === "NotAllowedError"
        ? "Accesso alla fotocamera negato. Consenti l’accesso o inserisci il codice manualmente."
        : "Fotocamera non disponibile. Inserisci il codice manualmente.";
      await stopCamera();
    }
  }

  function closeDialog(target) {
    if (target.open) target.close();
    if (target === dialog) stopCamera();
  }

  document.querySelectorAll("#add-card-top, #add-card-empty").forEach((button) => button.addEventListener("click", openAddDialog));
  document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => closeDialog(button.closest("dialog"))));
  document.querySelectorAll("dialog").forEach((element) => element.addEventListener("click", (event) => {
    if (event.target === element) closeDialog(element);
  }));
  dialog.addEventListener("close", stopCamera);
  $("#start-scan").addEventListener("click", startCamera);
  $("#stop-scan").addEventListener("click", stopCamera);
  $("#search-input").addEventListener("input", render);
  document.querySelectorAll(".filter-chip").forEach((button) => button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll(".filter-chip").forEach((chip) => chip.classList.toggle("selected", chip === button));
    render();
  }));
  $("#card-name").addEventListener("input", (event) => {
    const known = Object.keys(brandSlugs).find((brand) => brand === event.target.value.trim().toLowerCase());
    const logoInput = $("#card-logo");
    if (known && !logoInput.value) logoInput.placeholder = `Logo ufficiale di ${event.target.value.trim()} selezionato automaticamente`;
    else logoInput.placeholder = "https://... (URL dell’immagine logo)";
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const code = String(data.get("code") || "").trim();
    const name = String(data.get("name") || "").trim();
    const logo = String(data.get("logo") || "").trim();
    if (!name || !code) return;
    if (logo && !/^https?:\/\//i.test(logo)) {
      $("#card-logo").setCustomValidity("Inserisci un URL http o https valido.");
      $("#card-logo").reportValidity();
      $("#card-logo").setCustomValidity("");
      return;
    }
    const card = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name, category: String(data.get("category")), format: String(data.get("format")), code, logo
    };
    cards.unshift(card);
    if (!saveCards()) {
      cards.shift();
      return;
    }
    closeDialog(dialog);
    activeFilter = "Tutte";
    document.querySelectorAll(".filter-chip").forEach((chip) => chip.classList.toggle("selected", chip.dataset.filter === "Tutte"));
    render();
    showToast("Carta aggiunta al tuo portafoglio.");
  });
  $("#copy-code").addEventListener("click", async () => {
    const card = cards.find((entry) => entry.id === activeCardId);
    if (!card) return;
    try {
      await navigator.clipboard.writeText(card.code);
      showToast("Codice copiato.");
    } catch (error) {
      console.error("Impossibile copiare il codice.", error);
      showToast("Copia non disponibile: seleziona il codice manualmente.");
    }
  });
  $("#delete-card").addEventListener("click", () => {
    const index = cards.findIndex((entry) => entry.id === activeCardId);
    if (index < 0) return;
    const removed = cards.splice(index, 1)[0];
    if (!saveCards()) {
      cards.splice(index, 0, removed);
      return;
    }
    closeDialog($("#detail-dialog"));
    render();
    showToast("Carta rimossa.");
  });
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      $("#search-input").focus();
    }
  });
  $("#install-app").addEventListener("click", async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") showToast("Fidelity è stata installata.");
    installPrompt = null;
    $("#install-app").hidden = true;
  });
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    $("#install-app").hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    $("#install-app").hidden = true;
    showToast("Fidelity è stata installata.");
  });
  if ("serviceWorker" in navigator && window.isSecureContext && location.protocol !== "file:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js")
        .catch((error) => {
          console.error("Impossibile registrare il service worker.", error);
          showToast("La modalità offline non è disponibile.");
        });
    });
  }
  render();
})();
