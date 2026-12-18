/* ==========================================================================
   NOWSK — PORTFÓLIO
   Navegação, catálogo dinâmico, seleção de trabalhos, reveals e interface.
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var header = document.querySelector(".site-header");
  var views = Array.prototype.slice.call(document.querySelectorAll("[data-view]"));
  var viewLinks = Array.prototype.slice.call(document.querySelectorAll("[data-view-link]"));
  var scrollLinks = Array.prototype.slice.call(document.querySelectorAll("[data-scroll]"));
  var tabsNav = document.querySelector(".tabs");
  var tabIndicator = document.querySelector(".tab-indicator");
  var scrollProgress = document.querySelector("[data-scroll-progress]");
  var titles = {
    biografia: "Biografia — João Immianowsky (Nowsk)",
    trabalhos: "Nowsk — Direção de arte, 3D e tipografia",
    contato: "Contato — Nowsk"
  };
  var currentView = null;
  var autoScrollActive = false;
  var autoScrollTimer = null;

  /* --- Navegação entre abas ----------------------------------------------
     As abas vivem na mesma página: a rolagem percorre biografia → trabalhos
     → contato. O cabeçalho acompanha a seção em foco, com indicador
     deslizante nos links e uma linha de progresso de leitura.
     ---------------------------------------------------------------------- */
  function viewFromHash() {
    var id = window.location.hash.replace("#", "");
    for (var i = 0; i < views.length; i++) {
      if (views[i].getAttribute("data-view") === id) return id;
    }
    return null;
  }

  function revealIn(container) {
    var items = container.querySelectorAll("[data-reveal]");
    var vh = window.innerHeight || document.documentElement.clientHeight;
    Array.prototype.forEach.call(items, function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < vh && rect.bottom > 0) el.classList.add("is-visible");
    });
  }

  function headerHeight() {
    return header ? header.offsetHeight : 0;
  }

  function scrollTargetTop(target) {
    return Math.max(
      0,
      target.getBoundingClientRect().top + window.scrollY - headerHeight() - 18
    );
  }

  function scrollWindowTo(top, behavior) {
    /* "instant" ignora o scroll-behavior: smooth do CSS, usado na posição
       inicial para não animar milhares de pixels. */
    if (behavior === "instant") {
      var root = document.documentElement;
      var previous = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, top);
      root.style.scrollBehavior = previous;
      return;
    }
    window.scrollTo({ top: top, behavior: behavior });
  }

  function positionTabIndicator() {
    if (!tabsNav || !tabIndicator) return;
    var active = tabsNav.querySelector(".tab.is-active");
    if (!active) {
      tabsNav.classList.remove("has-indicator");
      return;
    }
    tabIndicator.style.width = active.offsetWidth + "px";
    tabIndicator.style.transform = "translateX(" + active.offsetLeft + "px)";
    tabsNav.classList.add("has-indicator");
  }

  function setActiveView(name, options) {
    options = options || {};
    if (!name) return;

    if (name === currentView) return;

    currentView = name;

    viewLinks.forEach(function (link) {
      if (!link.classList.contains("tab")) return;
      var active = link.getAttribute("data-view-link") === name;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    document.title = titles[name] || titles.biografia;
    positionTabIndicator();

    if (options.updateHash !== false && window.location.hash !== "#" + name) {
      try {
        if (options.push) window.history.pushState({ view: name }, "", "#" + name);
        else window.history.replaceState({ view: name }, "", "#" + name);
      } catch (error) {
        // Alguns navegadores bloqueiam history em file:// — a navegação segue sem atualizar a URL.
      }
    }
  }

  function goToView(name, options) {
    options = options || {};
    var target = document.getElementById(name);
    if (!target) return;

    setActiveView(name, { push: options.push, updateHash: options.updateHash });

    var top = scrollTargetTop(target);
    var instant = options.instant || reduceMotion;

    /* Enquanto a rolagem programática acontece, o scroll-spy fica pausado
       para a aba não piscar entre a origem e o destino. */
    if (autoScrollTimer) {
      window.clearTimeout(autoScrollTimer);
      autoScrollTimer = null;
    }
    autoScrollActive = !instant && Math.abs(window.scrollY - top) > 4;
    if (autoScrollActive) {
      autoScrollTimer = window.setTimeout(endAutoScroll, 3500);
    }

    scrollWindowTo(top, instant ? "instant" : "smooth");
  }

  function endAutoScroll() {
    if (autoScrollTimer) {
      window.clearTimeout(autoScrollTimer);
      autoScrollTimer = null;
    }
    if (!autoScrollActive) return;
    autoScrollActive = false;
    requestScrollUI();
  }

  window.addEventListener("scrollend", endAutoScroll);

  function updateScrollUI() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);

    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (scrollProgress) {
      scrollProgress.style.transform = "scaleX(" + ratio + ")";
    }

    if (!views.length || autoScrollActive) return;

    var activeName;
    if (max > 0 && window.scrollY >= max - 2) {
      activeName = views[views.length - 1].getAttribute("data-view");
    } else {
      var probe = headerHeight() + Math.min(window.innerHeight * 0.34, 280);
      var candidate = views[0];
      views.forEach(function (view) {
        if (view.getBoundingClientRect().top <= probe) candidate = view;
      });
      activeName = candidate.getAttribute("data-view");
    }

    setActiveView(activeName);
  }

  var scrollTicking = false;
  function requestScrollUI() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(function () {
      scrollTicking = false;
      updateScrollUI();
    });
  }

  viewLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
      var name = link.getAttribute("data-view-link");
      if (!name) return;
      event.preventDefault();
      goToView(name, { push: true });
    });
  });

  window.addEventListener("popstate", function () {
    var name = viewFromHash();
    if (name) goToView(name, { instant: true });
  });

  window.addEventListener("hashchange", function () {
    var name = viewFromHash();
    if (name && name !== currentView) goToView(name, { instant: true });
  });

  window.addEventListener("scroll", requestScrollUI, { passive: true });
  window.addEventListener("resize", function () {
    positionTabIndicator();
    requestScrollUI();
  });

  function applyInitialPosition() {
    var name = viewFromHash();
    if (name && document.getElementById(name)) {
      scrollWindowTo(scrollTargetTop(document.getElementById(name)), "instant");
      setActiveView(name, { updateHash: false });
      positionTabIndicator();
      return;
    }
    updateScrollUI();
  }

  /* --- Rolagem interna ---------------------------------------------------- */
  scrollLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
      var hash = link.getAttribute("href");
      if (!hash || hash.charAt(0) !== "#") return;

      if (hash === "#top") {
        event.preventDefault();
        scrollWindowTo(0, reduceMotion ? "auto" : "smooth");
        return;
      }

      var el = document.querySelector(hash);
      if (!el) return;

      event.preventDefault();
      var headerHeight = header ? header.offsetHeight : 0;
      var top = el.getBoundingClientRect().top + window.scrollY - headerHeight - 18;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: reduceMotion ? "auto" : "smooth"
      });
    });
  });

  /* --- Reveals ------------------------------------------------------------ */
  var revealObserver = null;

  if ("IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -7% 0px", threshold: 0.06 }
    );

    Array.prototype.forEach.call(document.querySelectorAll("[data-reveal]"), function (el) {
      revealObserver.observe(el);
    });
  } else {
    Array.prototype.forEach.call(document.querySelectorAll("[data-reveal]"), function (el) {
      el.classList.add("is-visible");
    });
  }

  function observeReveals(scope) {
    var items = scope.querySelectorAll("[data-reveal]");
    Array.prototype.forEach.call(items, function (el) {
      if (revealObserver) revealObserver.observe(el);
      else el.classList.add("is-visible");
    });
  }

  /* --- Catálogo de projetos ---------------------------------------------- */
  var PROJECTS = Array.isArray(window.NK_PROJECTS) ? window.NK_PROJECTS.slice() : [];
  var STORAGE_KEY = "nk-portfolio-selection-v1";
  var projectById = {};
  PROJECTS.forEach(function (project) {
    projectById[project.id] = project;
  });

  function knownIds(ids) {
    var seen = {};
    return ids.filter(function (id) {
      if (!projectById[id] || seen[id]) return false;
      seen[id] = true;
      return true;
    });
  }

  function orderedIds(set) {
    return PROJECTS.map(function (project) {
      return project.id;
    }).filter(function (id) {
      return set[id];
    });
  }

  function setFrom(ids) {
    var set = {};
    knownIds(ids).forEach(function (id) {
      set[id] = true;
    });
    return set;
  }

  var fileSelection = setFrom(
    Array.isArray(window.NK_SELECTION)
      ? window.NK_SELECTION
      : PROJECTS.map(function (project) {
          return project.id;
        })
  );

  function readStoredSelection() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? setFrom(parsed) : null;
    } catch (error) {
      return null;
    }
  }

  function persistSelection(set) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orderedIds(set)));
    } catch (error) {
      // Sem localStorage (modo privado ou file://), a seleção vale só nesta sessão.
    }
  }

  var applied = readStoredSelection() || setFrom(orderedIds(fileSelection));

  var worksGrid = document.getElementById("works-grid");
  var worksCount = document.getElementById("works-count");
  var archiveNote = document.getElementById("works-archive-note");
  var worksToolbar = document.getElementById("works-toolbar");
  var selectionButton = document.getElementById("open-selection");
  var selectionButtonCount = document.getElementById("selection-button-count");

  /* --- Modo curadoria -----------------------------------------------------
     O botão de seleção é visível apenas para o dono da página, ativado por
     um parâmetro de URL. É discrição visual, não segurança: o site é
     estático e não tem login.
     ---------------------------------------------------------------------- */
  var OWNER_STORAGE_KEY = "nk-owner-mode-v1";
  var BIO_PHOTO_STORAGE_KEY = "nk-bio-photo-v1";
  var ownerMode = false;

  /* --- Foto da biografia -------------------------------------------------- */
  var bioPhotoOptions = [
    { id: "main", src: "assets/img/bio/main.svg", label: "Principal" },
    { id: "photo-1", src: "assets/img/bio/photo-1.svg", label: "Foto 1" },
    { id: "photo-2", src: "assets/img/bio/photo-2.svg", label: "Foto 2" },
    { id: "photo-3", src: "assets/img/bio/photo-3.svg", label: "Foto 3" },
    { id: "photo-4", src: "assets/img/bio/photo-4.svg", label: "Foto 4" },
    { id: "photo-5", src: "assets/img/bio/photo-5.svg", label: "Foto 5" }
  ];
  var currentBioPhoto = "main";

  function loadBioPhoto() {
    try {
      var stored = window.localStorage.getItem(BIO_PHOTO_STORAGE_KEY);
      if (stored) {
        var parsed = JSON.parse(stored);
        if (parsed && parsed.id) {
          currentBioPhoto = parsed.id;
        }
      }
    } catch (error) {
      // Ignora erros de localStorage
    }
    applyBioPhoto(currentBioPhoto);
  }

  function applyBioPhoto(photoId) {
    var bioPhotoEl = document.getElementById("bio-photo");
    var previewEl = document.getElementById("curator-bio-photo-preview");
    var option = bioPhotoOptions.find(function (o) { return o.id === photoId; });
    var src = option ? option.src : "assets/img/bio/main.webp";
    
    if (bioPhotoEl) bioPhotoEl.src = src;
    if (previewEl) previewEl.src = src;
    
    // Update active state in options
    var optionsContainer = document.getElementById("bio-photo-options");
    if (optionsContainer) {
      Array.prototype.forEach.call(optionsContainer.querySelectorAll(".bio-photo-option"), function (el) {
        el.classList.toggle("is-active", el.getAttribute("data-photo-id") === photoId);
      });
    }
  }

  function persistBioPhoto(photoId) {
    try {
      window.localStorage.setItem(BIO_PHOTO_STORAGE_KEY, JSON.stringify({ id: photoId, timestamp: Date.now() }));
    } catch (error) {
      // Ignora ambientes sem localStorage
    }
    currentBioPhoto = photoId;
    applyBioPhoto(photoId);
  }

  function buildBioPhotoOptions() {
    var container = document.getElementById("bio-photo-options");
    if (!container) return;
    
    container.textContent = "";
    
    bioPhotoOptions.forEach(function (option) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "bio-photo-option" + (option.id === currentBioPhoto ? " is-active" : "");
      button.setAttribute("data-photo-id", option.id);
      button.setAttribute("aria-label", "Selecionar " + option.label);
      button.setAttribute("aria-pressed", option.id === currentBioPhoto ? "true" : "false");
      
      var img = document.createElement("img");
      img.src = option.src;
      img.alt = "";
      img.loading = "lazy";
      button.appendChild(img);
      
      button.addEventListener("click", function () {
        persistBioPhoto(option.id);
      });
      
      container.appendChild(button);
    });
  }

  function handleBioPhotoUpload(file) {
    if (!file || !file.type.startsWith("image/")) return;
    
    var reader = new FileReader();
    reader.onload = function (e) {
      var dataUrl = e.target.result;
      var newId = "custom-" + Date.now();
      
      // Add to options
      bioPhotoOptions.push({
        id: newId,
        src: dataUrl,
        label: "Personalizada " + (bioPhotoOptions.filter(function(o) { return o.id.startsWith("custom-"); }).length + 1)
      });
      
      // Rebuild options and select the new one
      buildBioPhotoOptions();
      persistBioPhoto(newId);
    };
    reader.readAsDataURL(file);
  }

  function removeOwnerParam() {
    var params = new URLSearchParams(window.location.search);
    if (!params.has("curadoria")) return;
    params.delete("curadoria");
    var query = params.toString();
    var next =
      window.location.pathname +
      (query ? "?" + query : "") +
      window.location.hash;
    try {
      window.history.replaceState(window.history.state, "", next);
    } catch (error) {
      // Em file:// alguns navegadores bloqueiam replaceState.
    }
  }

  function readOwnerMode() {
    var enabled = false;
    try {
      enabled = window.localStorage.getItem(OWNER_STORAGE_KEY) === "1";
    } catch (error) {
      // Sem localStorage, o modo vale apenas nesta sessão.
    }

    var requested = null;
    try {
      requested = new URLSearchParams(window.location.search).get("curadoria");
    } catch (error) {
      requested = null;
    }

    if (requested === "1") {
      enabled = true;
      try {
        window.localStorage.setItem(OWNER_STORAGE_KEY, "1");
      } catch (error) {}
      removeOwnerParam();
    } else if (requested === "0") {
      enabled = false;
      try {
        window.localStorage.removeItem(OWNER_STORAGE_KEY);
      } catch (error) {}
      removeOwnerParam();
    }

    return enabled;
  }

  function setOwnerMode(enabled) {
    ownerMode = !!enabled;

    try {
      if (ownerMode) window.localStorage.setItem(OWNER_STORAGE_KEY, "1");
      else window.localStorage.removeItem(OWNER_STORAGE_KEY);
    } catch (error) {
      // Ignora ambientes sem localStorage.
    }

    if (worksToolbar) {
      worksToolbar.hidden = !ownerMode;
      if (ownerMode) revealIn(worksToolbar);
    }

    renderWorks();

    if (!ownerMode) closeSelection();
  }

  function pad(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function buildWorkCard(project, position) {
    var rhythm = ["work--wide", "work--narrow", "work--narrow", "work--wide", "work--wide", "work--narrow"];
    var article = document.createElement("article");
    article.className = "work " + rhythm[position % rhythm.length];
    article.setAttribute("data-reveal", "");

    var button = document.createElement("button");
    button.type = "button";
    button.className = "work-media";
    button.setAttribute("data-project", project.id);
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", "project-dialog");
    button.setAttribute("aria-label", "Abrir projeto " + project.title);

    var image = document.createElement("img");
    image.src = project.image;
    image.alt = project.alt || "Imagem do projeto " + project.title;
    image.width = 808;
    image.height = 632;
    image.decoding = "async";
    image.loading = position < 2 ? "eager" : "lazy";
    button.appendChild(image);

    var view = document.createElement("span");
    view.className = "work-view";
    view.appendChild(document.createTextNode("Ver projeto "));
    var arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    view.appendChild(arrow);
    button.appendChild(view);

    var info = document.createElement("div");
    info.className = "work-info";

    var number = document.createElement("span");
    number.className = "work-num";
    number.textContent = pad(position + 1);

    var text = document.createElement("div");
    text.className = "work-text";
    var heading = document.createElement("h3");
    heading.textContent = project.title;
    var category = document.createElement("p");
    category.textContent = project.category;
    text.appendChild(heading);
    text.appendChild(category);

    var year = document.createElement("span");
    year.className = "work-year";
    year.textContent = project.year;

    info.appendChild(number);
    info.appendChild(text);
    info.appendChild(year);

    article.appendChild(button);
    article.appendChild(info);
    return article;
  }

  function buildEmptyState() {
    var empty = document.createElement("div");
    empty.className = "works-empty";

    var title = document.createElement("p");
    title.className = "works-empty-title";
    title.textContent = ownerMode
      ? "Nenhum trabalho selecionado."
      : "Nenhum trabalho publicado no momento.";

    var note = document.createElement("p");
    note.className = "works-empty-note";
    note.textContent = ownerMode
      ? "Use o seletor para escolher quais projetos aparecem nesta página."
      : "Volte em breve para ver os novos trabalhos.";

    empty.appendChild(title);
    empty.appendChild(note);

    if (ownerMode) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "btn-select";
      button.textContent = "Selecionar trabalhos";
      button.addEventListener("click", openSelection);
      empty.appendChild(button);
    }

    return empty;
  }

  function renderWorks() {
    if (!worksGrid) return;
    var visible = PROJECTS.filter(function (project) {
      return applied[project.id];
    });

    worksGrid.textContent = "";

    if (!visible.length) {
      worksGrid.appendChild(buildEmptyState());
    } else {
      visible.forEach(function (project, position) {
        worksGrid.appendChild(buildWorkCard(project, position));
      });
      observeReveals(worksGrid);
    }

    updateWorksMeta(visible.length);
  }

  function updateWorksMeta(count) {
    if (typeof count !== "number") {
      count = PROJECTS.filter(function (project) {
        return applied[project.id];
      }).length;
    }
    if (worksCount) worksCount.textContent = count + " de " + PROJECTS.length;
    if (archiveNote) {
      archiveNote.textContent =
        PROJECTS.length +
        " projetos publicados no Behance entre 2020 e 2024 — " +
        count +
        (count === 1 ? " visível nesta página." : " visíveis nesta página.");
    }
    if (selectionButtonCount) selectionButtonCount.textContent = String(count);
  }

  if (worksGrid) {
    worksGrid.addEventListener("click", function (event) {
      var target = event.target;
      while (target && target !== worksGrid) {
        if (target.getAttribute && target.getAttribute("data-project")) {
          openProject(target.getAttribute("data-project"), target);
          return;
        }
        target = target.parentNode;
      }
    });
  }

  /* --- Dialog do projeto -------------------------------------------------- */
  var dialog = document.getElementById("project-dialog");
  var dialogImage = document.getElementById("dialog-image");
  var dialogIndex = document.getElementById("dialog-index");
  var dialogTitle = document.getElementById("dialog-title");
  var dialogDesc = document.getElementById("dialog-desc");
  var dialogMeta = document.getElementById("dialog-meta");
  var dialogTags = document.getElementById("dialog-tags");
  var dialogLink = document.getElementById("dialog-link");
  var closeButton = dialog ? dialog.querySelector("[data-close]") : null;
  var lastTrigger = null;

  function fillMeta(rows) {
    if (!dialogMeta) return;
    dialogMeta.textContent = "";
    (rows || []).forEach(function (row) {
      var wrap = document.createElement("div");
      var dt = document.createElement("dt");
      var dd = document.createElement("dd");
      dt.textContent = row[0];
      dd.textContent = row[1];
      wrap.appendChild(dt);
      wrap.appendChild(dd);
      dialogMeta.appendChild(wrap);
    });
  }

  function fillTags(tags) {
    if (!dialogTags) return;
    dialogTags.textContent = "";
    (tags || []).forEach(function (tag) {
      var li = document.createElement("li");
      li.textContent = tag;
      dialogTags.appendChild(li);
    });
  }

  function openProject(id, trigger) {
    var project = projectById[id];
    if (!project || !dialog) return;

    var visibleIds = orderedIds(applied);
    var position = visibleIds.indexOf(id);

    lastTrigger = trigger || null;
    if (dialogImage) {
      dialogImage.src = project.image;
      dialogImage.alt = project.alt || "Imagem do projeto " + project.title;
    }
    if (dialogIndex) dialogIndex.textContent = position >= 0 ? pad(position + 1) : "";
    if (dialogTitle) dialogTitle.textContent = project.title;
    if (dialogDesc) dialogDesc.textContent = project.description || "";
    fillMeta(project.meta);
    fillTags(project.tags);

    if (dialogLink) {
      if (project.link) {
        dialogLink.href = project.link;
        dialogLink.hidden = false;
      } else {
        dialogLink.hidden = true;
      }
    }

    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    document.body.classList.add("dialog-open");
  }

  function closeProject() {
    if (!dialog) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    syncDialogState();
  }

  function syncDialogState() {
    var open =
      (dialog && (dialog.open || dialog.hasAttribute("open"))) ||
      (selectionDialog && (selectionDialog.open || selectionDialog.hasAttribute("open")));
    document.body.classList.toggle("dialog-open", !!open);
  }

  if (dialog) {
    if (closeButton) {
      closeButton.addEventListener("click", closeProject);
    }

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) closeProject();
    });

    dialog.addEventListener("close", function () {
      syncDialogState();
      if (lastTrigger) lastTrigger.focus();
    });
  }

  /* --- Seletor de trabalhos ---------------------------------------------- */
  var selectionDialog = document.getElementById("selection-dialog");
  var selectionGrid = document.getElementById("selection-grid");
  var selectionSearch = document.getElementById("selection-search");
  var selectionYears = document.getElementById("selection-years");
  var selectionStatus = document.getElementById("selection-status");
  var selectionFeedback = document.getElementById("selection-feedback");
  var selectAllButton = document.querySelector("[data-select-all]");
  var selectNoneButton = document.querySelector("[data-select-none]");
  var applyButton = document.querySelector("[data-selection-apply]");
  var resetButton = document.querySelector("[data-selection-reset]");
  var downloadButton = document.querySelector("[data-selection-download]");
  var copyButton = document.querySelector("[data-selection-copy]");
  var exitButton = document.querySelector("[data-selection-exit]");
  var selectionClose = selectionDialog
    ? selectionDialog.querySelector("[data-selection-close]")
    : null;

  var draft = setFrom(orderedIds(applied));
  var yearFilter = "all";
  var filteredIds = [];
  var lastSelectionTrigger = null;
  var feedbackTimer = null;

  function normalize(text) {
    return String(text)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function yearsOfProjects() {
    var seen = {};
    var years = [];
    PROJECTS.forEach(function (project) {
      if (!seen[project.year]) {
        seen[project.year] = true;
        years.push(project.year);
      }
    });
    return years.sort().reverse();
  }

  function buildYearChips() {
    if (!selectionYears) return;
    selectionYears.textContent = "";

    var all = document.createElement("button");
    all.type = "button";
    all.className = "selection-year is-active";
    all.setAttribute("data-year", "all");
    all.setAttribute("aria-pressed", "true");
    all.textContent = "Todos";
    selectionYears.appendChild(all);

    yearsOfProjects().forEach(function (year) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "selection-year";
      chip.setAttribute("data-year", year);
      chip.setAttribute("aria-pressed", "false");
      chip.textContent = year;
      selectionYears.appendChild(chip);
    });
  }

  function setActiveYearChip() {
    if (!selectionYears) return;
    Array.prototype.forEach.call(
      selectionYears.querySelectorAll("[data-year]"),
      function (chip) {
        var active = chip.getAttribute("data-year") === yearFilter;
        chip.classList.toggle("is-active", active);
        chip.setAttribute("aria-pressed", active ? "true" : "false");
      }
    );
  }

  function buildSelectionItem(project, matches) {
    var item = document.createElement("li");
    item.className = "selection-item";
    item.setAttribute("data-id", project.id);
    item.hidden = !matches;
    item.classList.toggle("is-checked", !!draft[project.id]);

    var label = document.createElement("label");
    label.className = "selection-card";

    var thumb = document.createElement("span");
    thumb.className = "selection-thumb";
    var image = document.createElement("img");
    image.src = project.thumb || project.image;
    image.alt = "";
    image.width = 202;
    image.height = 158;
    image.loading = "lazy";
    thumb.appendChild(image);

    var body = document.createElement("span");
    body.className = "selection-card-body";

    var checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = project.id;
    checkbox.checked = !!draft[project.id];

    var text = document.createElement("span");
    text.className = "selection-card-text";
    var title = document.createElement("strong");
    title.textContent = project.title;
    var meta = document.createElement("small");
    meta.textContent = project.category + " · " + project.year;
    text.appendChild(title);
    text.appendChild(meta);

    body.appendChild(checkbox);
    body.appendChild(text);
    label.appendChild(thumb);
    label.appendChild(body);
    item.appendChild(label);
    return item;
  }

  function renderSelection() {
    if (!selectionGrid) return;

    var query = normalize(selectionSearch ? selectionSearch.value.trim() : "");
    filteredIds = [];
    selectionGrid.textContent = "";

    PROJECTS.forEach(function (project) {
      var haystack = normalize(
        [project.title, project.category, project.year, (project.tags || []).join(" ")].join(" ")
      );
      var matches =
        (yearFilter === "all" || project.year === yearFilter) &&
        (!query || haystack.indexOf(query) !== -1);
      if (matches) filteredIds.push(project.id);
      selectionGrid.appendChild(buildSelectionItem(project, matches));
    });

    updateSelectionStatus();
  }

  function updateSelectionStatus() {
    if (!selectionStatus) return;
    var count = orderedIds(draft).length;
    var text = count + " de " + PROJECTS.length + " selecionados";
    if (filteredIds.length !== PROJECTS.length) {
      text += " · " + filteredIds.length + " no filtro";
    }
    selectionStatus.textContent = text;
  }

  function setFeedback(message) {
    if (!selectionFeedback) return;
    selectionFeedback.textContent = message;
    if (feedbackTimer) window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(function () {
      selectionFeedback.textContent = "";
    }, 5000);
  }

  function openSelection() {
    if (!ownerMode || !selectionDialog) return;
    lastSelectionTrigger = document.activeElement;
    draft = setFrom(orderedIds(applied));
    yearFilter = "all";
    if (selectionSearch) selectionSearch.value = "";
    setActiveYearChip();
    renderSelection();
    buildBioPhotoOptions();
    setFeedback("");

    if (typeof selectionDialog.showModal === "function") {
      selectionDialog.showModal();
    } else {
      selectionDialog.setAttribute("open", "");
    }
    document.body.classList.add("dialog-open");

    window.setTimeout(function () {
      if (selectionSearch) selectionSearch.focus();
    }, 60);
  }

  function closeSelection() {
    if (!selectionDialog) return;
    if (typeof selectionDialog.close === "function" && selectionDialog.open) {
      selectionDialog.close();
    } else {
      selectionDialog.removeAttribute("open");
    }
    syncDialogState();
  }

  function applySelection() {
    applied = setFrom(orderedIds(draft));
    persistSelection(applied);
    renderWorks();
    closeSelection();
    if (lastSelectionTrigger && lastSelectionTrigger.focus) lastSelectionTrigger.focus();
  }

  function resetSelection() {
    draft = setFrom(orderedIds(fileSelection));
    applied = setFrom(orderedIds(fileSelection));
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      // Ignora ambientes sem localStorage.
    }
    renderSelection();
    renderWorks();
    setFeedback("Seleção padrão restaurada a partir de assets/js/selection.js.");
  }

  function selectionSource(set) {
    var ids = orderedIds(set);
    var body = ids
      .map(function (id) {
        return '  "' + id + '"';
      })
      .join(",\n");
    return (
      "/* ==========================================================================\n" +
      "   NK PORTFÓLIO — SELEÇÃO DE TRABALHOS\n" +
      "   IDs que aparecem na página. Substitua assets/js/selection.js por este arquivo.\n" +
      "   ========================================================================== */\n" +
      "window.NK_SELECTION = [\n" +
      body +
      (body ? "\n" : "") +
      "];\n"
    );
  }

  function downloadSelection() {
    var source = selectionSource(draft);
    try {
      var blob = new Blob([source], { type: "text/javascript;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = "selection.js";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
      setFeedback("Download iniciado. Substitua assets/js/selection.js pelo arquivo baixado.");
    } catch (error) {
      setFeedback("Não foi possível baixar o arquivo neste navegador.");
    }
  }

  function copySelection() {
    var source = selectionSource(draft);

    function done() {
      setFeedback("Código copiado. Cole em assets/js/selection.js.");
    }

    function fallback() {
      var area = document.createElement("textarea");
      area.value = source;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        done();
      } catch (error) {
        setFeedback("Não foi possível copiar automaticamente. Use o download.");
      }
      document.body.removeChild(area);
    }

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(source).then(done, fallback);
    } else {
      fallback();
    }
  }

  if (selectionButton) selectionButton.addEventListener("click", openSelection);

  if (selectionDialog) {
    if (selectionClose) selectionClose.addEventListener("click", closeSelection);

    selectionDialog.addEventListener("click", function (event) {
      if (event.target === selectionDialog) closeSelection();
    });

    selectionDialog.addEventListener("close", function () {
      syncDialogState();
      if (lastSelectionTrigger && lastSelectionTrigger.focus) lastSelectionTrigger.focus();
    });
  }

  if (selectionSearch) {
    selectionSearch.addEventListener("input", renderSelection);
  }

  if (selectionYears) {
    selectionYears.addEventListener("click", function (event) {
      var chip = event.target;
      while (chip && chip !== selectionYears) {
        if (chip.getAttribute && chip.getAttribute("data-year")) {
          yearFilter = chip.getAttribute("data-year");
          setActiveYearChip();
          renderSelection();
          return;
        }
        chip = chip.parentNode;
      }
    });
  }

  if (selectionGrid) {
    selectionGrid.addEventListener("change", function (event) {
      var input = event.target;
      if (!input || input.type !== "checkbox") return;
      if (input.checked) draft[input.value] = true;
      else delete draft[input.value];

      var item = input;
      while (item && item !== selectionGrid) {
        if (item.classList && item.classList.contains("selection-item")) {
          item.classList.toggle("is-checked", input.checked);
          break;
        }
        item = item.parentNode;
      }
      updateSelectionStatus();
    });
  }

  if (selectAllButton) {
    selectAllButton.addEventListener("click", function () {
      filteredIds.forEach(function (id) {
        draft[id] = true;
      });
      renderSelection();
    });
  }

  if (selectNoneButton) {
    selectNoneButton.addEventListener("click", function () {
      filteredIds.forEach(function (id) {
        delete draft[id];
      });
      renderSelection();
    });
  }

  if (applyButton) applyButton.addEventListener("click", applySelection);
  if (resetButton) resetButton.addEventListener("click", resetSelection);
  if (downloadButton) downloadButton.addEventListener("click", downloadSelection);
  if (copyButton) copyButton.addEventListener("click", copySelection);

  if (exitButton) {
    exitButton.addEventListener("click", function () {
      setOwnerMode(false);
    });
  }

  /* --- Upload de foto da biografia ---------------------------------------- */
  var bioPhotoUpload = document.getElementById("bio-photo-upload");
  if (bioPhotoUpload) {
    bioPhotoUpload.addEventListener("change", function (event) {
      var file = event.target.files[0];
      if (file) handleBioPhotoUpload(file);
      // Reset input to allow selecting the same file again
      event.target.value = "";
    });
  }

  /* --- Relógio do Rio ----------------------------------------------------- */
  var clock = document.querySelector("[data-clock]");
  if (clock) {
    var formatter = new Intl.DateTimeFormat("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "America/Sao_Paulo"
    });

    function updateClock() {
      clock.textContent = formatter.format(new Date());
    }
    updateClock();
    window.setInterval(updateClock, 30000);
  }

  /* --- Estado inicial ----------------------------------------------------- */
  ownerMode = readOwnerMode();
  if (worksToolbar) worksToolbar.hidden = !ownerMode;
  buildYearChips();
  renderWorks();
  loadBioPhoto();

  /* A posição inicial depende dos cards já montados, por isso vem depois
     de renderWorks(). */
  applyInitialPosition();

  window.addEventListener("load", function () {
    positionTabIndicator();
    requestScrollUI();
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      positionTabIndicator();
    });
  }

  window.setTimeout(function () {
    var active = document.querySelector(".view.is-active");
    if (active) revealIn(active);
  }, 120);

  // Expose bio photo API for tests/tools (otherwise private to this IIFE)
  window.bioPhotoOptions = bioPhotoOptions;
  window.loadBioPhoto = loadBioPhoto;
  window.applyBioPhoto = applyBioPhoto;
  window.buildBioPhotoOptions = buildBioPhotoOptions;
  window.handleBioPhotoUpload = handleBioPhotoUpload;
  Object.defineProperty(window, "currentBioPhoto", {
    get: function () { return currentBioPhoto; }
  });
})();
