const header = document.querySelector(".site-header");
const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".main-nav");
const desktopQuery = window.matchMedia("(min-width: 1280px)");

function setExpanded(trigger, open) {
  trigger.setAttribute("aria-expanded", open ? "true" : "false");
}

function closeDropdowns() {
  document.querySelectorAll(".has-dropdown.is-open").forEach((item) => {
    item.classList.remove("is-open");
    const trigger = item.querySelector(".nav-link");
    if (trigger) setExpanded(trigger, false);
  });
}

function closeMenu() {
  nav.classList.remove("is-open");
  setExpanded(toggle, false);
  toggle.setAttribute("aria-label", "Open menu");
  document.body.classList.remove("nav-open");
  closeDropdowns();
}

toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  setExpanded(toggle, open);
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  document.body.classList.toggle("nav-open", open);
  if (!open) closeDropdowns();
});

document.querySelectorAll(".has-dropdown > .nav-link").forEach((trigger) => {
  trigger.addEventListener("click", (event) => {
    if (desktopQuery.matches) return;

    if (trigger.tagName === "A") event.preventDefault();

    const item = trigger.parentElement;
    const willOpen = !item.classList.contains("is-open");
    closeDropdowns();

    if (willOpen) {
      item.classList.add("is-open");
      setExpanded(trigger, true);
    }
  });
});

document.querySelectorAll(".has-dropdown").forEach((item) => {
  item.addEventListener("pointerleave", () => {
    item.classList.remove("is-dismissed");
    const active = document.activeElement;
    if (active && item.contains(active)) active.blur();
  });
});

document.querySelectorAll(".dropdown-link").forEach((link) => {
  link.addEventListener("click", (event) => {
    const href = (link.getAttribute("href") || "").trim();
    const item = link.closest(".has-dropdown");

    const dismiss = () => {
      link.blur();
      closeDropdowns();
      if (!desktopQuery.matches) closeMenu();
      if (item && desktopQuery.matches) item.classList.add("is-dismissed");
    };

    if (href === "#" || href === "") {
      event.preventDefault();
      dismiss();
      return;
    }

    let url;
    try {
      url = new URL(href, location.href);
    } catch {
      return;
    }

    const samePage = pageName(url.pathname) === pageName(location.pathname);
    if (!samePage || !url.hash) return;

    const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!target) return;

    event.preventDefault();
    dismiss();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (location.hash === url.hash) {
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      return;
    }

    if (reduce) history.pushState(null, "", url.hash);
    else location.hash = url.hash;
    if (reduce) {
      target.scrollIntoView({ behavior: "auto", block: "start" });
      markNavCurrent();
    }
  });
});

desktopQuery.addEventListener("change", (event) => {
  if (event.matches) closeMenu();
});

const pageName = (pathname) => pathname.split("/").pop() || "index.html";

const markNavCurrent = () => {
  const page = pageName(location.pathname);
  const hash = location.hash;

  document.querySelectorAll(".main-nav .nav-link, .main-nav .dropdown-link").forEach((link) => {
    link.removeAttribute("aria-current");
  });

  document.querySelectorAll(".main-nav a.nav-link, .main-nav a.dropdown-link").forEach((link) => {
    const url = new URL(link.getAttribute("href"), location.href);
    if (pageName(url.pathname) !== page) return;

    if (link.classList.contains("dropdown-link")) {
      if (url.hash && url.hash === hash) link.setAttribute("aria-current", "location");
      return;
    }

    if (!url.hash) link.setAttribute("aria-current", "page");
    else if (url.hash === hash) link.setAttribute("aria-current", "page");
  });

  const tracksButton = [...document.querySelectorAll(".has-dropdown > button.nav-link")].find((button) =>
    button.textContent.includes("Tracks")
  );
  if (tracksButton && page === "index.html" && (hash === "#tracks" || hash.startsWith("#track-"))) {
    tracksButton.setAttribute("aria-current", "page");
  }
};

markNavCurrent();
window.addEventListener("hashchange", markNavCurrent);

document.addEventListener("click", (event) => {
  if (!header.contains(event.target)) closeMenu();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

const markHeaderStuck = () => {
  header.classList.toggle("is-stuck", window.scrollY > 12);
};

markHeaderStuck();
window.addEventListener("scroll", markHeaderStuck, { passive: true });

const motionItems = document.querySelectorAll(".rise, .rise-img");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const heroVideo = document.querySelector(".hero-media video");

if (heroVideo && reduceMotion) {
  heroVideo.removeAttribute("autoplay");
  heroVideo.pause();
}

if (reduceMotion || !("IntersectionObserver" in window)) {
  motionItems.forEach((item) => item.classList.add("is-visible"));
} else {
  const motionObserver = new IntersectionObserver(
    (entries) => {
      const entering = entries.filter((entry) => entry.isIntersecting);
      entering.forEach((entry, index) => {
        entry.target.style.setProperty("--rise-delay", `${Math.min(index, 5) * 80}ms`);
        entry.target.classList.add("is-visible");
        motionObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.2, rootMargin: "0px 0px -8% 0px" }
  );

  motionItems.forEach((item) => motionObserver.observe(item));
}

const statValues = document.querySelectorAll(".numbers-value[data-count]");

const runCount = (el) => {
  const target = Number(el.dataset.count);
  const suffix = el.dataset.suffix || "";
  const duration = 1100;
  const start = performance.now();

  const step = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - (1 - progress) ** 3;
    el.textContent = `${Math.round(target * eased)}${suffix}`;
    if (progress < 1) requestAnimationFrame(step);
  };

  requestAnimationFrame(step);
};

if (!reduceMotion && statValues.length && "IntersectionObserver" in window) {
  const statObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        window.setTimeout(runCount, Number(el.dataset.delay || 0), el);
        statObserver.unobserve(el);
      });
    },
    { threshold: 0.5 }
  );

  statValues.forEach((el, index) => {
    el.dataset.delay = String(index * 90);
    statObserver.observe(el);
  });
}

const countdown = document.querySelector(".countdown-timer");

if (countdown) {
  const doorsOpen = new Date("2027-10-04T16:00:00Z");
  const values = {
    days: countdown.querySelector('[data-unit="days"]'),
    hours: countdown.querySelector('[data-unit="hours"]'),
    minutes: countdown.querySelector('[data-unit="minutes"]'),
    seconds: countdown.querySelector('[data-unit="seconds"]'),
  };

  const pad = (value) => String(value).padStart(2, "0");

  const tick = () => {
    const remaining = Math.max(0, doorsOpen.getTime() - Date.now());
    const totalSeconds = Math.floor(remaining / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    values.days.textContent = String(days);
    values.hours.textContent = pad(hours);
    values.minutes.textContent = pad(minutes);
    values.seconds.textContent = pad(seconds);
  };

  tick();
  window.setInterval(tick, 1000);
}

const setTrackOpen = (item, open) => {
  item.classList.toggle("is-open", open);
  const button = item.querySelector(".track-trigger");
  if (button) button.setAttribute("aria-expanded", open ? "true" : "false");
};

document.querySelectorAll(".track-trigger").forEach((button) => {
  button.addEventListener("click", () => {
    const item = button.closest(".track-item");
    setTrackOpen(item, !item.classList.contains("is-open"));
  });
});

const openTrackFromHash = () => {
  if (!location.hash.startsWith("#track-")) return;
  const item = document.getElementById(location.hash.slice(1));
  if (item?.classList.contains("track-item")) setTrackOpen(item, true);
};

openTrackFromHash();
window.addEventListener("hashchange", openTrackFromHash);
