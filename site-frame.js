// Draws the header and footer on every page and sets the theme.
// Load it in the head without defer or async, so everything is ready before the browser draws the page.

const siteRoot = new URL(".", document.currentScript.src);

const menu = [
  { section: "work", label: "Work", page: "index.html#projects" },
  { section: "documents", label: "Documents", page: "documents.html" },
];

// Pages in subfolders share this menu, so links start from the folder that holds this file.
function addressOf(page) {
  return new URL(page, siteRoot).href;
}

function switchTheme() {
  const isDark = document.documentElement.classList.toggle("dark-theme");
  localStorage.setItem("theme", isDark ? "dark" : "light");
}

// <site-header section="documents"> marks Documents in the menu. A page outside the menu leaves section out.
class SiteHeader extends HTMLElement {
  connectedCallback() {
    const section = this.getAttribute("section");
    if (section && !menu.some((item) => item.section === section)) {
      throw new Error(`<site-header section="${section}"> matches nothing in the menu list in site-frame.js.`);
    }

    const menuLinks = menu.map((item) => {
      const marked = item.section === section ? 'aria-current="true"' : "";
      return `<a href="${addressOf(item.page)}" ${marked}>${item.label}</a>`;
    });

    this.innerHTML = `
      <header class="site-header-row">
        <a class="site-name" href="${addressOf("index.html")}">Samuel Akuffo</a>
        <nav class="site-menu" aria-label="Main">${menuLinks.join("")}</nav>
        <a class="resume-link" href="${addressOf("files/resume.pdf")}">Resume</a>
        <button class="theme-button" type="button" aria-label="Switch between dark and light theme">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
          </svg>
        </button>
      </header>`;
    this.querySelector(".theme-button").addEventListener("click", switchTheme);
  }
}

class SiteFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <footer class="site-footer-row">
        <a href="mailto:samuelakuffo.kwame@gmail.com">Email</a>
        <a href="https://www.linkedin.com/in/samuel-akuffo-nb/" target="_blank">LinkedIn</a>
        <a href="https://github.com/KwameSA" target="_blank">GitHub</a>
        <a href="tel:+12407917558">Phone</a>
        <span>© 2026 Samuel Akuffo</span>
      </footer>`;
  }
}

customElements.define("site-header", SiteHeader);
customElements.define("site-footer", SiteFooter);

// Dark is the default. Reading the saved choice comes last because it fails in a browser that blocks
// storage, and by then the header, the footer and the dark theme are already set.
document.documentElement.classList.add("dark-theme");
if (localStorage.getItem("theme") === "light") {
  document.documentElement.classList.remove("dark-theme");
}
