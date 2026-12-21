class SiteHeader extends HTMLElement {
    connectedCallback() {
        const currentPage = location.pathname.split("/").pop() || "index.html";

        this.attachShadow({ mode: "open" }).innerHTML = `
            <style>
                :host { display: block; }
                header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 1rem;
                    padding: 1rem 2rem;
                    background: #222;
                    color: white;
                }
                a { color: inherit; }
                nav ul {
                    display: flex;
                    gap: 1rem;
                    margin: 0;
                    padding: 0;
                    list-style: none;
                }
            </style>
            <header>
                <a href="./index.html">Interactive Fiction</a>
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