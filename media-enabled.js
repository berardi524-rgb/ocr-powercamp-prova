const CONSENT_KEY = "ocrPowerCampConsentV1";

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
  });
  document.querySelectorAll('link[data-optional-font]').forEach((link) => link.remove());
  const hero = document.querySelector(".hero-image");
  if (hero) hero.style.backgroundImage = "";
}

function enableOptionalMedia() {
  document.querySelectorAll("img[data-external-src]").forEach((image) => {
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

  const hero = document.querySelector(".hero-image");
  if (hero) {
    hero.style.backgroundImage = "linear-gradient(90deg, #090a0ae8 0%, #090a0a9c 47%, #090a0a28 100%), linear-gradient(0deg, #101112 0%, transparent 42%), url('https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=2200&q=90')";
  }
}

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

document.querySelectorAll(".discipline-panel").forEach((panel) => {
  const mediaTrack = panel.querySelector(".panel-media-track");
  if (!mediaTrack) return;

  let slides = [...mediaTrack.querySelectorAll("figure")];
  let currentSlide = 0;
  let timer = null;

  function showSlide(index) {
    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle("is-active", slideIndex === index);
      const video = slideIndex === index && !panel.hidden ? slide.querySelector("video") : null;
      if (video && video.preload === "none") {
        video.preload = "metadata";
        video.load();
      }
    });
  }

  function stopCarousel() {
    if (timer) window.clearInterval(timer);
    timer = null;
  }

  function startCarousel() {
    stopCarousel();
    showSlide(currentSlide);
    if (slides.length > 1) {
      timer = window.setInterval(() => {
        currentSlide = (currentSlide + 1) % slides.length;
        showSlide(currentSlide);
      }, 5000);
    }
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

async function setupLocalMedia() {
  let catalog;
  try {
    const response = await fetch("assets/media/media.json?v=18", { cache: "no-cache" });
    if (!response.ok) return;
    catalog = await response.json();
  } catch (_) {
    return;
  }
  const files = (section, type) => catalog[section]?.[type] || [];
  const imagePath = (section, file) => "assets/media/" + section + "/foto/" + file;
  const coverPhoto = files("copertina", "foto")[0];
  const galleryPhotos = [
    ...(coverPhoto ? [imagePath("copertina", coverPhoto)] : []),
    ...["kids", "circolo"].flatMap((section) => files(section, "foto").map((file) => imagePath(section, file)))
  ];
  function setImage(image, path, alt) {
    image.src = path;
    image.alt = alt;
    image.hidden = false;
    image.removeAttribute("data-external-src");
  }
  function addSlide(track, kind, path, label) {
    const figure = document.createElement("figure");
    const caption = document.createElement("figcaption");
    caption.textContent = label;
    if (kind === "video") {
      const video = document.createElement("video");
      const source = document.createElement("source");
      video.controls = true;
      video.playsInline = true;
      video.preload = "none";
      source.src = path;
      source.type = "video/mp4";
      video.append(source);
      figure.classList.add("media-video");
      figure.append(video, caption);
    } else {
      const image = document.createElement("img");
      setImage(image, path, label);
      figure.append(image, caption);
    }
    track.append(figure);
  }
  document.querySelectorAll(".gallery-card img").forEach((image, index) => {
    if (galleryPhotos[index]) setImage(image, galleryPhotos[index], image.alt);
    else image.hidden = true;
  });
  document.querySelectorAll(".discipline-open").forEach((button) => {
    const section = button.dataset.discipline;
    const photos = files(section, "foto");
    const videos = files(section, "video");
    const cardImage = button.querySelector(".discipline-image img");
    const cardPhoto = photos[0] ? imagePath(section, photos[0]) : coverPhoto ? imagePath("copertina", coverPhoto) : null;
    if (cardImage && cardPhoto) setImage(cardImage, cardPhoto, cardImage.alt);
    else if (cardImage) cardImage.hidden = true;
    const panel = document.querySelector("#panel-" + section);
    const track = panel?.querySelector(".panel-media-track");
    if (!track) return;
    track.replaceChildren();
    photos.forEach((file, index) => addSlide(track, "photo", imagePath(section, file), section.toUpperCase() + " FOTO " + (index + 1)));
    videos.forEach((file, index) => addSlide(track, "video", "assets/media/" + section + "/video/" + file, section.toUpperCase() + " VIDEO " + (index + 1)));
    if (!track.childElementCount) {
      const placeholder = document.createElement("figure");
      placeholder.className = "media-placeholder";
      placeholder.textContent = "MATERIALE IN ARRIVO";
      track.append(placeholder);
    }
    panel._refreshCarousel?.([...track.querySelectorAll("figure")]);
  });
  if (coverPhoto) {
    const coverPath = imagePath("copertina", coverPhoto);
    const fieldImage = document.querySelector(".field-film > img");
    if (fieldImage) setImage(fieldImage, coverPath, "Allenamento OCR Power-Camp");
    const hero = document.querySelector(".hero-image");
    if (hero) hero.style.backgroundImage = "linear-gradient(90deg, #090a0ae8 0%, #090a0a9c 47%, #090a0a28 100%), linear-gradient(0deg, #101112 0%, transparent 42%), url('" + coverPath + "')";
  }
}
setupLocalMedia();
