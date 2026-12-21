class SiteHeader extends HTMLElement {
    connectedCallback() {
        const currentPage = location.pathname.split("/").pop() || "index.html";

        this.attachShadow({ mode: "open" }).innerHTML = `
            <style>
                :host {
                    display: block;
                    border-bottom: 4px solid var(--header-accent, #5b9e9a);
                    background: var(--header-background, #3a230a);
                    color: var(--header-foreground, #fbf8e9);
                }

                .bar {
                    width: min(var(--header-content-width, 72rem), calc(100% - 2 * var(--header-gutter, 1.5rem)));
                    min-height: 5rem;
                    margin-inline: auto;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 1.25rem 2rem;
                }

                a {
                    color: inherit;
                    font-family: "Bowlby One SC", Impact, sans-serif;
                    font-size: clamp(1rem, 2.5vw, 1.3rem);
                    line-height: 1.2;
                    text-decoration: none;
                }

                .brand {
                    flex: 0 1 auto;
                    color: #eee9c1;
                }

                nav ul {
                    display: flex;
                    flex-wrap: wrap;
                    justify-content: flex-end;
                    gap: 0.35rem;
                    margin: 0;
                    padding: 0;
                    list-style: none;
                }

                nav a {
                    display: block;
                    padding: 0.55rem 0.85rem;
                    border: 1px solid transparent;
                    border-radius: 0.55rem;
                    font-family: "DM Sans", sans-serif;
                    font-size: 0.95rem;
                    font-weight: 700;
                    transition: background-color 160ms ease, color 160ms ease;
                }

                nav a:hover,
                nav a[aria-current="page"] {
                    background: var(--header-accent, #5b9e9a);
                    color: #20180e;
                }

                a:focus-visible {
                    outline: 3px solid #eee9c1;
                    outline-offset: 3px;
                }

                @media (max-width: 38rem) {
                    .bar {
                        align-items: flex-start;
                        flex-direction: column;
                        gap: 0.4rem;
                        padding-block: 0.85rem;
                    }

                    nav ul {
                        justify-content: flex-start;
                    }

                    nav a {
                        padding: 0.45rem 0.7rem;
                    }
                }

                @media (prefers-reduced-motion: reduce) {
                    nav a { transition: none; }
                }
            </style>
            <header class="bar">
                <a class="brand" href="./index.html">Interactive Fiction</a>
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