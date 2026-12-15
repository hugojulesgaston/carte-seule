// 1. Initialisation de la carte
window.L = window.L || window.leaflet;
const map = L.map('map', {
    center: [46.603354, 1.888334],
    zoom: 6,
    minZoom: 2,
    maxZoom: 14,
    zoomControl: true,
    attributionControl: false
});

// Détection du paramètre d'URL (?vue=monde)
const urlParams = new URLSearchParams(window.location.search);
const isWorldInitial = urlParams.get('vue') === 'monde';

let franceBounds = null;
let worldLayer = null;

// 2a. Chargement du fond Monde (50m sans Antarctique)
fetch('world-geo-50m.json')
    .then(response => response.json())
    .then(worldData => {
        worldLayer = L.geoJSON(worldData, {
            style: {
                fillColor: '#f8fafc',
                weight: 1,
                opacity: 1,
                color: '#94a3b8',
                fillOpacity: 1
            }
        }).addTo(map);

        worldLayer.bringToBack();

        // Si l'URL demande la vue Monde, cadre immédiatement dessus
        if (isWorldInitial) {
            map.fitBounds(worldLayer.getBounds());
        }
    })
    .catch(err => console.warn('Fichier GeoJSON Monde non trouvé :', err));

// 2b. Chargement du contour France
fetch('metropole.geojson')
    .then(response => response.json())
    .then(geojsonData => {
        const franceLayer = L.geoJSON(geojsonData, {
            style: {
                fillColor: '#ffffff',
                weight: 2,
                opacity: 1,
                color: '#2c3e50',
                fillOpacity: 1
            }
        }).addTo(map);

        franceBounds = franceLayer.getBounds();

        // Vue par défaut sur la France uniquement si ?vue=monde n'est pas actif
        if (!isWorldInitial) {
            map.fitBounds(franceBounds);
        }
    });

// 2c. Bouton de contrôle France / Monde (synchronisé avec le zoom)
const viewControl = L.control({ position: 'topleft' });

viewControl.onAdd = function () {
    const div = L.DomUtil.create('div', 'leaflet-bar view-switcher');
    L.DomEvent.disableClickPropagation(div);

    const flagFrSvg = `
        <svg width="18" height="12" viewBox="0 0 3 2" style="border-radius: 1px; box-shadow: 0 0 1px rgba(0,0,0,0.4);">
            <rect width="1" height="2" x="0" fill="#002395"/>
            <rect width="1" height="2" x="1" fill="#ffffff"/>
            <rect width="1" height="2" x="2" fill="#ed2939"/>
        </svg>
    `;

    div.innerHTML = `
        <a href="#" id="btn-france" class="${!isWorldInitial ? 'active-view' : ''}" title="Vue France">${flagFrSvg}</a>
        <a href="#" id="btn-world" class="${isWorldInitial ? 'active-view' : ''}" title="Vue Monde">🌍</a>
    `;

    const btnFrance = div.querySelector('#btn-france');
    const btnWorld = div.querySelector('#btn-world');

    // Fonction qui met à jour l'état visuel (blanc vs grisé)
    function updateActiveViewButton() {
        const currentZoom = map.getZoom();
        const center = map.getCenter();

        // Considéré en "Vue France" si zoom >= 5 ET centré sur la zone France métropolitaine
        const isInFranceZone = currentZoom >= 5 &&
            center.lat >= 41 && center.lat <= 52 &&
            center.lng >= -6 && center.lng <= 10;

        if (isInFranceZone) {
            btnFrance.classList.add('active-view');
            btnWorld.classList.remove('active-view');
        } else {
            btnWorld.classList.add('active-view');
            btnFrance.classList.remove('active-view');
        }
    }

    // Écoute le zoom manuel (molette/pincement) et le déplacement de la carte
    map.on('zoomend moveend', updateActiveViewButton);

    btnFrance.onclick = (e) => {
        e.preventDefault();
        if (franceBounds) {
            map.flyToBounds(franceBounds, { duration: 1.2 });
        }
    };

    btnWorld.onclick = (e) => {
        e.preventDefault();
        if (worldLayer) {
            map.flyToBounds(worldLayer.getBounds(), { duration: 1.2 });
        } else {
            map.flyTo([25, 10], 2, { duration: 1.2 });
        }
    };

    return div;
};

viewControl.addTo(map);



// 3. Formes SVG
function createShapeIcon(forme, couleur) {
    let svgShape = '';
    const size = 22;
    const shapeName = forme ? forme.trim().toLowerCase() : 'cercle';
    const fillColor = couleur ? couleur.trim() : '#3498db';

    switch (shapeName) {
        case 'carre':
            svgShape = `<rect x="3" y="3" width="16" height="16" fill="${fillColor}" stroke="#fff" stroke-width="2"/>`;
            break;
        case 'triangle':
            svgShape = `<polygon points="11,2 20,19 2,19" fill="${fillColor}" stroke="#fff" stroke-width="2"/>`;
            break;
        case 'losange':
            svgShape = `<polygon points="11,1 21,11 11,21 1,11" fill="${fillColor}" stroke="#fff" stroke-width="2"/>`;
            break;
        case 'hexagone':
            svgShape = `<polygon points="11,1 20,6 20,16 11,21 2,16 2,6" fill="${fillColor}" stroke="#fff" stroke-width="2"/>`;
            break;
        case 'etoile':
            svgShape = `<polygon points="11,1 14,8 21,8 15,13 17,20 11,16 5,20 7,13 1,8 8,8" fill="${fillColor}" stroke="#fff" stroke-width="1.5"/>`;
            break;
        case 'croix':
            svgShape = `<polygon points="8,2 14,2 14,8 20,8 20,14 14,14 14,20 8,20 8,14 2,14 2,8 8,8" fill="${fillColor}" stroke="#fff" stroke-width="1.5"/>`;
            break;
        case 'pin':
            svgShape = `<path d="M11 1C6.5 1 3 4.5 3 9c0 5.5 8 12 8 12s8-6.5 8-12c0-4.5-3.5-8-8-8z" fill="${fillColor}" stroke="#fff" stroke-width="1.5"/>`;
            break;
        case 'cercle':
        default:
            svgShape = `<circle cx="11" cy="11" r="8" fill="${fillColor}" stroke="#fff" stroke-width="2"/>`;
            break;
    }

    return L.divIcon({
        className: 'custom-shape',
        html: `<svg width="${size}" height="${size}" viewBox="0 0 22 22">${svgShape}</svg>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2]
    });
}

// 3bis. Légende discrète fixe sur la carte
const legend = L.control({ position: 'bottomright' });

legend.onAdd = function () {
    const div = L.DomUtil.create('div', 'map-legend');
	const legend = L.control({ position: 'topleft' });
    L.DomEvent.disableClickPropagation(div);
    L.DomEvent.disableScrollPropagation(div);

    const getSvg = (forme, couleur) => createShapeIcon(forme, couleur).options.html;

    div.innerHTML = `
        <div class="map-legend-body">
            <div class="legend-item">
                <span class="legend-icon-slot">${getSvg('pin', '#2ecc71')}</span>
                Chantier à mon compte
            </div>
            <div class="legend-item">
                <span class="legend-icon-slot">${getSvg('pin', '#e67e22')}</span>
                Chantier en collaboration
            </div>
            <div class="legend-item">
                <span class="legend-icon-slot">${getSvg('pin', '#f1c40f')}</span>
                Chantier de ma formation
            </div>
            <div class="legend-group">
                <div class="legend-item">
                    <span class="legend-icon-slot">${getSvg('pin', '#3498db')}</span>
                    Chantier collectif
                </div>
                <div class="legend-subitems">
                    <div class="legend-subitem">
                        <span class="legend-subicon-slot">${getSvg('cercle', '#2c3e50')}</span>
                        Rencontres charpentesques
                    </div>
                    <div class="legend-subitem">
                        <span class="legend-subicon-slot">${getSvg('cercle', '#2c3e50')}</span>
                        Charpentiers sans frontière
                    </div>
                </div>
            </div>
        </div>
    `;

    return div;
};

legend.addTo(map);

// 4. Lecture du CSV et regroupement dynamique intégré
let allPointsData = [];
const markersLayerGroup = L.layerGroup().addTo(map);

Papa.parse('points.csv', {
    download: true,
    header: true,
    skipEmptyLines: true,
    complete: function(results) {
        allPointsData = results.data.filter(p => !isNaN(parseFloat(p.lat)) && !isNaN(parseFloat(p.lon)));
        renderDynamicMarkers();
    }
});

// Recalcule l'affichage à chaque changement de zoom
map.on('zoomend', renderDynamicMarkers);

function renderDynamicMarkers() {
    markersLayerGroup.clearLayers();
    const thresholdPx = 28;
    const visited = new Array(allPointsData.length).fill(false);

    for (let i = 0; i < allPointsData.length; i++) {
        if (visited[i]) continue;
        visited[i] = true;

        const p1 = allPointsData[i];
        const lat1 = parseFloat(p1.lat);
        const lon1 = parseFloat(p1.lon);
        const pt1 = map.latLngToContainerPoint(L.latLng(lat1, lon1));

        const cluster = [p1];

        for (let j = i + 1; j < allPointsData.length; j++) {
            if (visited[j]) continue;
            const p2 = allPointsData[j];
            const pt2 = map.latLngToContainerPoint(L.latLng(parseFloat(p2.lat), parseFloat(p2.lon)));
            const dist = Math.hypot(pt1.x - pt2.x, pt1.y - pt2.y);

            if (dist < thresholdPx) {
                visited[j] = true;
                cluster.push(p2);
            }
        }

        if (cluster.length === 1) {
            const marker = L.marker(L.latLng(lat1, lon1), {
                icon: createShapeIcon(p1.forme, p1.couleur)
            }).addTo(markersLayerGroup);

            if (p1.infobulle) {
                marker.bindTooltip(p1.infobulle, { direction: 'top', offset: L.point(0, -10) });
            }
            marker.on('click', () => openCarouselModal(p1.infobulle, p1.id, p1.pref));
        } else {
            let sumLat = 0, sumLon = 0;
            cluster.forEach(p => {
                sumLat += parseFloat(p.lat);
                sumLon += parseFloat(p.lon);
            });
            const centerLat = sumLat / cluster.length;
            const centerLon = sumLon / cluster.length;

            const size = 38;
            const pinColor = '#e74c3c';
            const clusterIcon = L.divIcon({
                className: 'custom-shape',
                html: `
                    <div style="position: relative; width: ${size}px; height: ${size}px;">
                        <svg width="${size}" height="${size}" viewBox="0 0 22 22">
                            <path d="M11 1C6.5 1 3 4.5 3 9c0 5.5 8 12 8 12s8-6.5 8-12c0-4.5-3.5-8-8-8z" 
                                  fill="${pinColor}" stroke="#ffffff" stroke-width="1.5"/>
                        </svg>
                        <span style="position: absolute; top: 5px; left: 0; width: 100%; text-align: center; color: white; font-weight: bold; font-size: 11px; font-family: sans-serif;">
                            ${cluster.length}
                        </span>
                    </div>
                `,
                iconSize: L.point(size, size),
                iconAnchor: L.point(size / 2, size)
            });

            const clusterMarker = L.marker(L.latLng(centerLat, centerLon), { icon: clusterIcon }).addTo(markersLayerGroup);
            clusterMarker.bindTooltip(`${cluster.length} sites regroupés (cliquez pour zoomer)`, {
                direction: 'top',
                offset: L.point(0, -size)
            });

            clusterMarker.on('click', () => {
                const bounds = L.latLngBounds(cluster.map(p => L.latLng(parseFloat(p.lat), parseFloat(p.lon))));
                map.fitBounds(bounds, { padding: L.point(60, 60), maxZoom: 14 });
            });
        }
    }
}


// 5. Gestion de la modale, des titres, du texte et du Carrousel
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const modalDesc = document.getElementById('modal-desc');
const carouselImg = document.getElementById('carousel-img');
const carouselCaption = document.getElementById('carousel-caption');
const carouselCounter = document.getElementById('carousel-counter');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const defaultPageTitle = document.title;

let currentImages = [];
let currentCaptions = {}; // Dictionnaire { "1": "Légende 1", "3": "Légende 3" }
let currentIndex = 0;
let preferredIndex = 0;

function openCarouselModal(infobulle, id, pref) {
    const titre = (infobulle && infobulle.trim() !== '') ? infobulle.trim() : 'Galerie photos';
    modalTitle.textContent = titre;
    document.title = titre;
    
    currentImages = [];
    currentCaptions = {};
    currentIndex = 0;

    const prefNum = parseInt(pref, 10);
    preferredIndex = (!isNaN(prefNum) && prefNum > 0) ? prefNum - 1 : 0;
    
    carouselImg.src = '';
    carouselImg.alt = 'Chargement des photos...';
    carouselCaption.textContent = '';
    carouselCounter.textContent = 'Recherche...';
    prevBtn.style.display = 'none';
    nextBtn.style.display = 'none';
    modalDesc.textContent = 'Chargement de la description...';
    modal.style.display = 'flex';

    if (!id || id.trim() === '') {
        modalDesc.textContent = 'Aucune description disponible.';
        updateCarousel();
        return;
    }

    const cleanId = id.trim();

    // Fonction interne pour découper le texte en paragraphes <p>
    function afficherTexteFormate(texteBrut) {
        modalDesc.innerHTML = '';
        const paragraphes = texteBrut.split(/\r?\n/).filter(ligne => ligne.trim() !== '');

        if (paragraphes.length === 0) {
            modalDesc.innerHTML = '<p>Aucune description disponible pour ce point.</p>';
            return;
        }

        paragraphes.forEach(ligne => {
            const p = document.createElement('p');
            p.textContent = ligne.trim();
            modalDesc.appendChild(p);
        });
    }

    // Chargement du texte global depuis texte/ID.txt
    fetch(`texte/${cleanId}.txt`)
        .then(response => {
            if (!response.ok) throw new Error('Fichier texte absent');
            return response.text();
        })
        .then(textData => {
            afficherTexteFormate(textData);
        })
        .catch(() => {
            modalDesc.innerHTML = '<p>Aucune description disponible pour ce point.</p>';
        });

    // Chargement des légendes depuis images/ID/legendes.csv via PapaParse
    const folderPath = `images/${cleanId}`;
    Papa.parse(`${folderPath}/legendes.csv`, {
        download: true,
        header: true,
        skipEmptyLines: true,
        complete: function(results) {
            results.data.forEach(row => {
                // Tolère "ID" ou "id" et "legende" ou "légende"
                const imgNum = (row.ID || row.id || '').trim();
                const text = (row.legende || row.légende || '').trim();
                if (imgNum && text) {
                    currentCaptions[imgNum] = text;
                }
            });

            // Met à jour la légende si l'image est déjà affichée
            if (currentImages.length > 0) {
                const activeImgNum = String(currentIndex + 1);
                carouselCaption.textContent = currentCaptions[activeImgNum] || '';
            }
        }
    });

    // Chargement séquentiel des photos depuis images/ID/
    loadSequentialImages(folderPath, 1);
}

function loadSequentialImages(folderPath, index) {
    const imgUrl = `${folderPath}/${index}.jpg`;
    const tester = new Image();

    tester.onload = function() {
        currentImages.push(imgUrl);

        if (currentImages.length - 1 === preferredIndex) {
            currentIndex = preferredIndex;
            updateCarousel();
        } else if (currentImages.length === 1) {
            currentIndex = 0;
            updateCarousel();
        } else {
            carouselCounter.textContent = `${currentIndex + 1} / ${currentImages.length}`;
            prevBtn.style.display = 'block';
            nextBtn.style.display = 'block';
        }

        loadSequentialImages(folderPath, index + 1);
    };

    tester.onerror = function() {
        if (currentImages.length > 0 && preferredIndex >= currentImages.length) {
            currentIndex = 0;
            updateCarousel();
        } else if (currentImages.length === 0) {
            updateCarousel();
        }
    };

    tester.src = imgUrl;
}

function updateCarousel() {
    resetZoom();
    if (currentImages.length === 0) {
        carouselImg.src = '';
        carouselImg.alt = 'Aucune image trouvée dans ce dossier';
        carouselCaption.textContent = '';
        carouselCounter.textContent = '0 / 0';
        prevBtn.style.display = 'none';
        nextBtn.style.display = 'none';
        return;
    }

    carouselImg.src = currentImages[currentIndex];
    
    // Correspondance exacte avec le numéro de l'image (1.jpg -> ID "1")
    const imgNumber = String(currentIndex + 1);
    carouselCaption.textContent = currentCaptions[imgNumber] || '';
    
    carouselCounter.textContent = `${currentIndex + 1} / ${currentImages.length}`;

    const showArrows = currentImages.length > 1 ? 'block' : 'none';
    prevBtn.style.display = showArrows;
    nextBtn.style.display = showArrows;
}

function changeSlide(direction) {
    if (currentImages.length <= 1) return;
    currentIndex = (currentIndex + direction + currentImages.length) % currentImages.length;
    updateCarousel();
}

function closeModal() {
    resetZoom();
    modal.style.display = 'none';
    carouselImg.src = '';
    carouselCaption.textContent = '';
    document.title = defaultPageTitle;
}

modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});

document.addEventListener('keydown', (e) => {
    if (modal.style.display === 'flex') {
        if (e.key === 'ArrowLeft') changeSlide(-1);
        if (e.key === 'ArrowRight') changeSlide(1);
        if (e.key === 'Escape') closeModal();
    }
});


// --- 6. ZOOM ET DÉPLACEMENT UNIVERSELS (SOURIS + SMARTPHONE) ---
const carouselContainer = document.querySelector('.carousel-container');
const zoomBadge = document.getElementById('zoom-badge');

let currentZoom = 1;
let translateX = 0;
let translateY = 0;
const minZoom = 1;
const maxZoom = 6;

let isDragging = false;
let startX = 0;
let startY = 0;
let initialPinchDist = null;
let initialPinchZoom = 1;
let hasMoved = false;

function applyTransform() {
    if (currentZoom <= 1) {
        currentZoom = 1;
        translateX = 0;
        translateY = 0;
        carouselImg.style.cursor = 'zoom-in';
        if (zoomBadge) zoomBadge.style.display = 'none';
    } else {
        carouselImg.style.cursor = isDragging ? 'grabbing' : 'grab';
        if (zoomBadge) {
            zoomBadge.textContent = `Zoom : ${currentZoom.toFixed(1)}x`;
            zoomBadge.style.display = 'block';
        }
    }
    carouselImg.style.transform = `translate(${translateX}px, ${translateY}px) scale(${currentZoom})`;
}

function resetZoom() {
    currentZoom = 1;
    translateX = 0;
    translateY = 0;
    isDragging = false;
    initialPinchDist = null;
    applyTransform();
}

// 1. Zoom à la molette (Ordinateur)
carouselContainer.addEventListener('wheel', function (e) {
    if (currentImages.length === 0) return;
    e.preventDefault();
    const step = 0.3;
    currentZoom = (e.deltaY < 0)
        ? Math.min(maxZoom, currentZoom + step)
        : Math.max(minZoom, currentZoom - step);
    applyTransform();
}, { passive: false });

// 2. Déplacement à la souris (Ordinateur)
carouselImg.addEventListener('mousedown', function (e) {
    if (currentZoom <= 1) return;
    e.preventDefault();
    isDragging = true;
    hasMoved = false;
    startX = e.clientX - translateX;
    startY = e.clientY - translateY;
    applyTransform();
});

window.addEventListener('mousemove', function (e) {
    if (!isDragging) return;
    hasMoved = true;
    translateX = e.clientX - startX;
    translateY = e.clientY - startY;
    applyTransform();
});

window.addEventListener('mouseup', function () {
    if (isDragging) {
        isDragging = false;
        applyTransform();
    }
});

// 3. Clic / Tapotement simple pour zoomer à 2.5x ou revenir à 1x
carouselImg.addEventListener('click', function () {
    if (currentImages.length === 0 || hasMoved) {
        hasMoved = false;
        return;
    }
    currentZoom = (currentZoom > 1) ? 1 : 2.5;
    applyTransform();
});

// 4. Tactile Smartphone : Pincement à 2 doigts + Glissement à 1 doigt
carouselContainer.addEventListener('touchstart', function (e) {
    if (currentImages.length === 0) return;

    if (e.touches.length === 2) {
        e.preventDefault();
        isDragging = false;
        initialPinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
        );
        initialPinchZoom = currentZoom;
    } else if (e.touches.length === 1 && currentZoom > 1) {
        isDragging = true;
        hasMoved = false;
        startX = e.touches[0].clientX - translateX;
        startY = e.touches[0].clientY - translateY;
    }
}, { passive: false });

carouselContainer.addEventListener('touchmove', function (e) {
    if (currentImages.length === 0) return;

    if (e.touches.length === 2 && initialPinchDist !== null) {
        e.preventDefault();
        const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
        );
        currentZoom = Math.max(minZoom, Math.min(maxZoom, initialPinchZoom * (dist / initialPinchDist)));
        applyTransform();
    } else if (e.touches.length === 1 && isDragging && currentZoom > 1) {
        e.preventDefault();
        hasMoved = true;
        translateX = e.touches[0].clientX - startX;
        translateY = e.touches[0].clientY - startY;
        applyTransform();
    }
}, { passive: false });

carouselContainer.addEventListener('touchend', function (e) {
    if (e.touches.length < 2) {
        initialPinchDist = null;
    }
    if (e.touches.length === 0) {
        isDragging = false;
    }
});
