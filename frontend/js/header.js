class SiteHeader extends HTMLElement {
    connectedCallback() {
        const currentPage = location.pathname.split("/").pop() || "index.html";

        this.attachShadow({ mode: "open" }).innerHTML = `
            <style>
                :host { display: block; background: #3a230a; color: #eee9c1; }
                /* three-colour band, like the stripes on a butterfly wing */
                :host::after {
                    content: ""; display: block; height: 16px;
                    background: linear-gradient(#a4530c 0 8px, #eee9c1 8px 11px, #8da28c 11px);
                }
                .bar {
                    width: min(var(--header-content-width, 68rem), calc(100% - 2 * var(--header-gutter, 1.5rem)));
                    margin-inline: auto; padding-block: 0.75rem; min-height: 5.25rem;
                    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 2rem;
                }
                a { color: inherit; font-family: "Sniglet", "Comic Sans MS", cursive; text-decoration: none; }
                .brand { display: flex; align-items: center; gap: 0.7rem; font-size: clamp(1.35rem, 4vw, 1.8rem); font-weight: 800; }
                .brand svg { width: 3.2rem; height: 3.2rem; flex: none; rotate: -6deg; }
                .brand:hover svg { rotate: 4deg; }
                ul { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 0; padding: 0; list-style: none; }
                nav a { display: block; padding: 0.45rem 1.1rem; border: 2px solid #eee9c1; border-radius: 2rem; font-size: 1.05rem; }
                nav a:hover { background: #8da28c; color: #3a230a; }
                nav a[aria-current="page"] { background: #eee9c1; color: #3a230a; box-shadow: 0 4px 0 #a4530c; }
                a:focus-visible { outline: 3px dashed #eee9c1; outline-offset: 4px; }
                @media (prefers-reduced-motion: reduce) { .brand svg { rotate: none; } }
            </style>
            <header class="bar">
                <a class="brand" href="./index.html">
                    <svg viewBox="0 0 48 48" aria-hidden="true" stroke="#eee9c1" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
                        <path fill="#a4530c" d="M3 12v28q12-4 21 2 9-6 21-2V12z"/>
                        <path fill="#fffdf0" stroke="#3a230a" stroke-width="1.5" d="M24 12Q17 5 7 8v27q10-2 17 3 7-5 17-3V8q-10-3-17 4z"/>
                        <path fill="none" stroke="#3a230a" stroke-width="1.8" d="M24 12v26M11 15q5-1 9 2M11 22q5-1 9 2M28 17q4-3 9-2M28 24q4-3 9-2"/>
                    </svg>
                    <span>Interactive Fiction</span>
                </a>
                <nav aria-label="Main navigation">
                    <ul>
                        <li><a href="./index.html" ${currentPage === "index.html" ? 'aria-current="page"' : ""}>Stories</a></li>
                        <li><a href="./story-editor.html" ${currentPage === "story-editor.html" ? 'aria-current="page"' : ""}>Create a story</a></li>
                    </ul>
                </nav>
            </header>
        `;
    }
}

customElements.define("site-header", SiteHeader);