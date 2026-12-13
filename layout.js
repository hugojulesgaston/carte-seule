document.addEventListener("DOMContentLoaded", function () {
    // 1. Insertion du Menu en haut de la page
    const headerHTML = `
        <nav class="site-navbar">
            <a href="index.html" class="site-brand">Le charpentier parigot</a>
            <div class="site-dropdown">
                <button class="site-dropbtn" id="menuBtn">Navigation &#9662;</button>
                <div id="siteDropdown" class="site-dropdown-content">
                    <a href="index.html">Accueil</a>
                    <a href="parcours.html">Parcours</a>
                    <a href="carte.html">Travaux</a>
                    <a href="news.html">News</a>
                    <a href="contact.html">Me contacter</a>
                </div>
            </div>
        </nav>
    `;

    // 2. Insertion du Footer en bas de la page
    const footerHTML = `
        <footer class="site-footer">
            &copy; 2026 Le charpentier parigot &mdash; 
            <a href="index.html">Accueil</a> | 
            <a href="parcours.html">Parcours</a> | 
            <a href="carte.html">Travaux</a> | 
            <a href="news.html">News</a> | 
            <a href="contact.html">Me contacter</a>
        </footer>
    `;

    document.body.insertAdjacentHTML("afterbegin", headerHTML);
    document.body.insertAdjacentHTML("beforeend", footerHTML);

    // 3. Mise en évidence automatique du lien correspondant à la page actuelle
    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    const menuLinks = document.querySelectorAll("#siteDropdown a");
    menuLinks.forEach(link => {
        if (link.getAttribute("href") === currentPage) {
            link.classList.add("active");
        }
    });

    // 4. Gestion de l'ouverture/fermeture au clic (mobile & tablette)
    const menuBtn = document.getElementById("menuBtn");
    const dropdown = document.getElementById("siteDropdown");

    menuBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        dropdown.classList.toggle("show");
    });

    window.addEventListener("click", function () {
        if (dropdown.classList.contains("show")) {
            dropdown.classList.remove("show");
        }
    });
});
