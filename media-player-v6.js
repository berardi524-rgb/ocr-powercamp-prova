const CONSENT_KEY = "ocrPowerCampConsentV1";

document.addEventListener("contextmenu", (event) => {
  if (event.target.closest("img, video")) event.preventDefault();
});

document.addEventListener("dragstart", (event) => {
  if (event.target.closest("img, video")) event.preventDefault();
});

const menuButton = document.querySelector(".menu-toggle");
const siteMenu = document.querySelector(".site-menu");
const menuLinks = siteMenu.querySelectorAll("a");

function setMenuOpen(isOpen) {
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Chiudi il menu" : "Apri il menu");
  siteMenu.classList.toggle("is-open", isOpen);
  siteMenu.inert = !isOpen;
  document.body.classList.toggle("menu-open", isOpen);
}

menuButton.addEventListener("click", () => {
  setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
});

menuLinks.forEach((link) => {
  link.addEventListener("click", () => setMenuOpen(false));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
    setMenuOpen(false);
    menuButton.focus();
  }
});

const banner = document.querySelector("#cookie-banner");
const privacyDialog = document.querySelector("#privacy-dialog");
const mediaPreference = document.querySelector("#consent-media");
const statisticsPreference = document.querySelector("#consent-statistics");

function readConsent() {
  try {
    return JSON.parse(localStorage.getItem(CONSENT_KEY));
  } catch (_) {
    return null;
  }
}

function writeConsent(consent) {
  consent.savedAt = new Date().toISOString();
  localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
}

function removeExternalResources() {
  document.querySelectorAll("img[data-external-src]").forEach((image) => {
    image.removeAttribute("src");
    image.hidden = true;
  });
  document.querySelectorAll('link[data-optional-font]').forEach((link) => link.remove());
  const hero = document.querySelector(".hero-image");
  if (hero) hero.style.backgroundImage = "linear-gradient(90deg, #090a0ae8 0%, #090a0a9c 47%, #090a0a28 100%), linear-gradient(0deg, #101112 0%, transparent 42%), linear-gradient(145deg, #171a1a 0%, #333637 100%)";
}

function enableOptionalMedia() {
  document.querySelectorAll("img[data-external-src]").forEach((image) => {
    image.hidden = false;
    if (!image.src) image.src = image.dataset.externalSrc;
  });

  const existingFont = document.querySelector('link[data-optional-font]');
  if (!existingFont) {
    const font = document.createElement("link");
    font.rel = "stylesheet";
    font.dataset.optionalFont = "true";
    font.href = "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700;800;900&family=Permanent+Marker&display=swap";
    document.head.appendChild(font);
  }

}

function setLocalImage(image, path, alt) {
  image.src = path;
  image.alt = alt;
  image.draggable = false;
  image.hidden = false;
  image.removeAttribute("data-external-src");
}

function addMediaSlide(track, kind, path, label) {
  const figure = document.createElement("figure");
  const caption = document.createElement("figcaption");
  caption.textContent = label;

  if (kind === "video") {
    const video = document.createElement("video");
    const source = document.createElement("source");
    video.controls = false;
    video.playsInline = true;
    video.muted = true;
    video.autoplay = true;
    video.preload = "none";
    source.src = path;
    const lowerPath = path.toLowerCase();
    if (lowerPath.endsWith(".webm")) source.type = "video/webm";
    else if (lowerPath.endsWith(".mov")) source.type = "video/quicktime";
    else source.type = "video/mp4";
    video.append(source);
    figure.classList.add("media-video");
    figure.append(video, caption);
  } else {
    const image = document.createElement("img");
    setLocalImage(image, path, label);
    figure.append(image, caption);
  }

  track.append(figure);
}

async function setupLocalMedia() {
  document.querySelectorAll("img[data-external-src]").forEach((image) => {
    image.removeAttribute("data-external-src");
    image.removeAttribute("src");
    image.hidden = true;
  });

  let catalog;
  let mediaTree;
  try {
    const treeCacheKey = "ocrPowerCampMediaTreeV1";
    const cachedTree = JSON.parse(localStorage.getItem(treeCacheKey) || "null");
    if (cachedTree?.savedAt && Date.now() - cachedTree.savedAt < 60000 && Array.isArray(cachedTree.files)) {
      mediaTree = cachedTree.files;
    } else {
      const response = await fetch("https://api.github.com/repos/berardi524-rgb/ocr-powercamp-prova/git/trees/main?recursive=1", { cache: "no-cache" });
      if (!response.ok) throw new Error("Media file list unavailable");
      mediaTree = (await response.json()).tree;
      try {
        localStorage.setItem(treeCacheKey, JSON.stringify({ savedAt: Date.now(), files: mediaTree }));
      } catch (_) {}
    }
  } catch (_) {
    try {
      const response = await fetch("assets/media/media.json", { cache: "no-cache" });
      if (!response.ok) return;
      catalog = await response.json();
    } catch (_) {
      return;
    }
  }

  const media = new Map();
  const ensureSection = (section) => {
    if (!media.has(section)) media.set(section, { foto: [], video: [] });
    return media.get(section);
  };

  if (mediaTree) {
    const imageExtensions = new Set(["jpg", "jpeg", "png", "webp"]);
    const videoExtensions = new Set(["mp4", "webm", "m4v", "mov"]);
    mediaTree.forEach((entry) => {
      if (entry.type !== "blob") return;
      const match = entry.path.match(/^assets\/media\/([^/]+)\/(foto|video)\/([^/]+)$/i);
      if (!match) return;
      const [, section, folder, file] = match;
      const extension = file.split(".").pop().toLowerCase();
      const kind = folder.toLowerCase() === "foto" ? "foto" : "video";
      if (kind === "foto" ? !imageExtensions.has(extension) : !videoExtensions.has(extension)) return;
      ensureSection(section)[kind].push(file);
    });
  } else {
    Object.entries(catalog).forEach(([section, entries]) => {
      const sectionMedia = ensureSection(section);
      sectionMedia.foto = entries.foto || [];
      sectionMedia.video = entries.video || [];
    });
  }

  media.forEach((sectionMedia) => {
    sectionMedia.foto.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
    sectionMedia.video.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
  });

  const files = (section, type) => media.get(section)?.[type] || [];
  const mediaPath = (section, folder, file) =>
    `assets/media/${section}/${folder}/${file}`.split("/").map(encodeURIComponent).join("/");
  const imagePath = (section, file) => mediaPath(section, "foto", file);

  const aboutSection = document.querySelector("#chi-siamo");
  const aboutTrack = aboutSection?.querySelector("[data-about-media-track]");
  if (aboutTrack) {
    files("chi-siamo", "foto").forEach((file, index) => {
      addMediaSlide(aboutTrack, "photo", imagePath("chi-siamo", file), `CHI SIAMO FOTO ${index + 1}`);
    });
    files("chi-siamo", "video").forEach((file, index) => {
      addMediaSlide(aboutTrack, "video", mediaPath("chi-siamo", "video", file), `CHI SIAMO VIDEO ${index + 1}`);
    });
    aboutTrack.hidden = aboutTrack.childElementCount === 0;
  }
  if (aboutSection && aboutTrack?.childElementCount) {
    aboutSection.hidden = false;
    aboutSection._refreshCarousel?.([...aboutTrack.querySelectorAll("figure")]);
  }

  const coverPhoto = files("copertina", "foto")[0];
  const disciplines = ["ocr", "od", "kids", "circolo", "altro"];
  const galleryTrack = document.querySelector(".gallery-track");
  const galleryPhotos = disciplines.flatMap((section) =>
    files(section, "foto").map((file) => ({ section, file }))
  );
  galleryTrack?.replaceChildren();
  galleryPhotos.forEach(({ section, file }, index) => {
    const figure = document.createElement("figure");
    figure.className = `gallery-card ${index % 2 ? "card-wide" : "card-tall"}`;
    const image = document.createElement("img");
    setLocalImage(image, imagePath(section, file), `${section.toUpperCase()} foto ${index + 1}`);
    const caption = document.createElement("figcaption");
    caption.textContent = `${section.replace("-", " ").toUpperCase()} · FOTO ${String(index + 1).padStart(2, "0")}`;
    figure.append(image, caption);
    galleryTrack?.append(figure);
  });
  const gallery = document.querySelector(".gallery");
  if (gallery) gallery.hidden = galleryPhotos.length === 0;

  document.querySelectorAll(".discipline-open").forEach((button) => {
    const discipline = button.dataset.discipline;
    const photos = files(discipline, "foto");
    const videos = files(discipline, "video");
    const cardImage = button.querySelector(".discipline-image img");
    const cardImageFrame = button.querySelector(".discipline-image");
    const cardPhoto = photos[0] ? imagePath(discipline, photos[0]) : null;
    if (cardImage && cardPhoto) {
      setLocalImage(cardImage, cardPhoto, cardImage.alt);
      cardImageFrame.hidden = false;
      button.classList.remove("discipline-open--no-media");
    } else if (cardImage) {
      cardImage.removeAttribute("data-external-src");
      cardImage.hidden = true;
      cardImageFrame.hidden = true;
      button.classList.add("discipline-open--no-media");
    }

    const track = document.querySelector(`#panel-${discipline} .panel-media-track`);
    if (!track) return;
    track.replaceChildren();
    photos.forEach((file, index) => {
      addMediaSlide(track, "photo", imagePath(discipline, file), `${discipline.toUpperCase()} FOTO ${index + 1}`);
    });
    videos.forEach((file, index) => {
      addMediaSlide(track, "video", mediaPath(discipline, "video", file), `${discipline.toUpperCase()} VIDEO ${index + 1}`);
    });

    const mediaBlock = track.closest(".panel-media");
    if (mediaBlock) mediaBlock.hidden = !track.childElementCount;
    document.querySelector(`#panel-${discipline}`)?._refreshCarousel?.([...track.querySelectorAll("figure")]);
  });

  const fieldImage = document.querySelector(".field-film > img");
  const eventPhoto = files("eventi", "foto")[0];
  const ocrPhoto = files("ocr", "foto")[0];
  if (fieldImage) {
    fieldImage.removeAttribute("data-external-src");
    const file = eventPhoto || ocrPhoto;
    const section = eventPhoto ? "eventi" : "ocr";
    if (file) setLocalImage(fieldImage, imagePath(section, file), "Allenamento OCR Power-Camp");
    else {
      fieldImage.hidden = true;
      document.querySelector(".field-film")?.setAttribute("hidden", "");
    }
  }
  const partnerCards = [...document.querySelectorAll(".partner-card")];
  const partnerPhotos = files("partner", "foto");
  const partnerSection = document.querySelector("#partner");
  if (partnerSection) partnerSection.hidden = partnerPhotos.length === 0;
  partnerCards.forEach((card, index) => {
    const file = partnerPhotos[index];
    if (!file) {
      card.hidden = true;
      return;
    }
    card.replaceChildren();
    card.hidden = false;
    const image = document.createElement("img");
    setLocalImage(image, imagePath("partner", file), `Partner ${index + 1}`);
    card.append(image);
  });
  if (coverPhoto) {
    const hero = document.querySelector(".hero-image");
    if (hero) hero.style.backgroundImage = `linear-gradient(90deg, #090a0ae8 0%, #090a0a9c 47%, #090a0a28 100%), linear-gradient(0deg, #101112 0%, transparent 42%), url('${imagePath("copertina", coverPhoto)}')`;
  }
}

setupLocalMedia();

function applyConsent(consent) {
  if (consent?.media) {
    enableOptionalMedia();
  } else {
    removeExternalResources();
  }
}

function closeBanner() {
  banner.hidden = true;
  document.body.classList.remove("consent-pending");
}

function saveAndClose(consent) {
  writeConsent(consent);
  applyConsent(consent);
  closeBanner();
  if (privacyDialog.open) privacyDialog.close();
}

function showPreferences() {
  const current = readConsent() || { media: false, statistics: false };
  mediaPreference.checked = Boolean(current.media);
  statisticsPreference.checked = Boolean(current.statistics);
  if (typeof privacyDialog.showModal === "function") {
    privacyDialog.showModal();
  } else {
    privacyDialog.setAttribute("open", "");
  }
}

const currentConsent = readConsent();
applyConsent(currentConsent);

if (!currentConsent) {
  banner.hidden = false;
  document.body.classList.add("consent-pending");
} else {
  closeBanner();
}

document.querySelector("#cookie-accept").addEventListener("click", () => {
  saveAndClose({ media: true, statistics: false });
});

document.querySelector("#cookie-reject").addEventListener("click", () => {
  saveAndClose({ media: false, statistics: false });
});

document.querySelector("#cookie-preferences").addEventListener("click", showPreferences);
document.querySelector("#privacy-close").addEventListener("click", () => privacyDialog.close());

document.querySelector("#privacy-save").addEventListener("click", () => {
  saveAndClose({ media: mediaPreference.checked, statistics: statisticsPreference.checked });
});

document.querySelectorAll(".privacy-open").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventEvent?.();
    event.preventDefault();
    showPreferences();
  });
});

document.querySelectorAll("a[data-external-url]").forEach((link) => {
  link.addEventListener("click", (event) => {
    const consent = readConsent();
    if (!consent?.media) {
      event.preventDefault();
      showPreferences();
    }
  });
});

document.querySelectorAll(".discipline-open").forEach((button) => {
  button.addEventListener("click", () => {
    const target = document.querySelector(`#${button.dataset.discipline ? `panel-${button.dataset.discipline}` : ""}`);
    if (!target) return;

    const isOpen = !target.hidden;
    document.querySelectorAll(".discipline-panel").forEach((panel) => {
      panel.hidden = true;
      panel._stopCarousel?.();
    });
    document.querySelectorAll(".discipline-open").forEach((item) => {
      item.setAttribute("aria-expanded", "false");
    });

    if (!isOpen) {
      target.hidden = false;
      button.setAttribute("aria-expanded", "true");
      target._startCarousel?.();
      target.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });
});

document.querySelectorAll(".panel-close").forEach((button) => {
  button.addEventListener("click", () => {
    const panel = button.closest(".discipline-panel");
    panel._stopCarousel?.();
    panel.hidden = true;
    const discipline = panel.id.replace("panel-", "");
    const opener = document.querySelector(`[data-discipline="${discipline}"]`);
    opener?.setAttribute("aria-expanded", "false");
    opener?.focus();
  });
});

[
  ...document.querySelectorAll(".discipline-panel"),
  document.querySelector("#chi-siamo")
].filter(Boolean).forEach((panel) => {
  const mediaTrack = panel.querySelector(".panel-media-track");
  if (!mediaTrack) return;

  let slides = [...mediaTrack.querySelectorAll("figure")];
  let currentSlide = 0;
  let timer = null;

  function schedulePhotoAdvance() {
    if (timer) window.clearTimeout(timer);
    timer = null;
    if (!panel.hidden && slides.length > 1 && !slides[currentSlide]?.querySelector("video")) {
      timer = window.setTimeout(() => {
        currentSlide = (currentSlide + 1) % slides.length;
        showSlide(currentSlide);
      }, 6000);
    }
  }

  function showSlide(index) {
    currentSlide = index;
    if (timer) window.clearTimeout(timer);
    timer = null;
    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle("is-active", slideIndex === index);
      if (slideIndex !== index) {
        const inactiveVideo = slide.querySelector("video");
        if (inactiveVideo) {
          inactiveVideo.pause();
          inactiveVideo.currentTime = 0;
        }
      }
      const video = slideIndex === index && !panel.hidden ? slide.querySelector("video") : null;
      if (video) {
        video.muted = true;
        video.autoplay = true;
        video.playsInline = true;
        video.preload = "auto";
        video.currentTime = 0;
        video.onended = () => {
          currentSlide = (currentSlide + 1) % slides.length;
          showSlide(currentSlide);
        };
        video.play().catch(() => {});
      }
    });
    schedulePhotoAdvance();
  }

  function stopCarousel() {
    if (timer) window.clearTimeout(timer);
    timer = null;
    slides.forEach((slide) => {
      const video = slide.querySelector("video");
      if (video) {
        video.pause();
        video.currentTime = 0;
      }
    });
  }

  function startCarousel() {
    stopCarousel();
    showSlide(currentSlide);
  }

  function refreshCarousel(nextSlides) {
    slides = nextSlides;
    if (currentSlide >= slides.length) currentSlide = 0;
    showSlide(currentSlide);
  }

  panel._startCarousel = startCarousel;
  panel._stopCarousel = stopCarousel;
  panel._refreshCarousel = refreshCarousel;
  showSlide(0);
});

