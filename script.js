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

async function loadLocalMediaMap() {
  try {
    const response = await fetch("assets/media/media.json", { cache: "no-store" });
    if (!response.ok) return null;
    return await response.json();
  } catch (_) {
    return null;
  }
}

async function checkLocalImage(path, image) {
  try {
    const response = await fetch(path, { method: "HEAD", cache: "no-store" });
    if (response.ok) image.src = path;
  } catch (_) {}
}

async function applyLocalMedia() {
  const map = await loadLocalMediaMap();
  if (!map) return;

  ["ocr", "od", "kids", "circolo", "altro"].forEach((discipline) => {
    const panel = document.querySelector(`#panel-${discipline}`);
    if (!panel) return;

    const photoList = map[discipline]?.foto || [];
    const images = panel.querySelectorAll(".panel-media-track figure img");
    photoList.forEach((fileName, index) => {
      if (images[index]) {
        checkLocalImage(`assets/media/${discipline}/foto/${fileName}`, images[index]);
      }
    });
  });

  const hero = document.querySelector(".hero-image");
  if (hero && map.copertina?.foto?.[0]) {
    const heroImage = `assets/media/copertina/foto/${map.copertina.foto[0]}`;
    fetch(heroImage, { method: "HEAD", cache: "no-store" }).then((response) => {
      if (response.ok) {
        hero.style.backgroundImage = `linear-gradient(90deg, #090a0ae8 0%, #090a0a9c 47%, #090a0a28 100%), linear-gradient(0deg, #101112 0%, transparent 42%), url('${heroImage}')`;
      }
    }).catch(() => {});
  }

  const partnerCards = document.querySelectorAll(".partner-card");
  (map.partner?.foto || []).forEach((fileName, index) => {
    if (!partnerCards[index]) return;

    let image = partnerCards[index].querySelector("img");
    if (!image) {
      image = document.createElement("img");
      partnerCards[index].prepend(image);
    }
    checkLocalImage(`assets/media/partner/foto/${fileName}`, image);
  });
}

async function applyLocalVideos() {
  const map = await loadLocalMediaMap();
  if (!map) return;

  ["ocr", "od", "kids", "circolo", "altro"].forEach((discipline) => {
    const panel = document.querySelector(`#panel-${discipline}`);
    if (!panel) return;

    const track = panel.querySelector(".panel-media-track");
    const placeholder = panel.querySelector(".media-placeholder");
    const videos = map[discipline]?.video || [];
    if (!track || !videos.length) return;

    videos.forEach((fileName, index) => {
      const videoPath = `assets/media/${discipline}/video/${fileName}`;
      fetch(videoPath, { method: "HEAD", cache: "no-store" }).then((response) => {
        if (!response.ok) return;

        const video = document.createElement("video");
        video.controls = true;
        video.playsInline = true;
        video.preload = "metadata";
        video.muted = true;
        video.src = videoPath;

        if (index === 0 && placeholder) {
          placeholder.innerHTML = "";
          placeholder.appendChild(video);
          placeholder.classList.remove("media-placeholder");
          placeholder.classList.add("media-video");
        } else {
          const figure = document.createElement("figure");
          figure.className = "media-video";
          figure.appendChild(video);
          track.appendChild(figure);
        }

        panel._refreshCarousel?.([...track.querySelectorAll("figure")]);
      }).catch(() => {});
    });
  });
}

applyLocalMedia();
applyLocalVideos();