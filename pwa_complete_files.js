// ========================================
// FICHIER 1 : manifest.json
// ========================================
{
  "name": "Simulateur FFTT Tennis de Table",
  "short_name": "FFTT Simulator",
  "description": "Application pour calculer et suivre vos points FFTT de tennis de table",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#2563eb",
  "orientation": "portrait",
  "icons": [
    {
      "src": "icon-72.png",
      "sizes": "72x72",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "icon-96.png",
      "sizes": "96x96",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "icon-128.png",
      "sizes": "128x128",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "icon-144.png",
      "sizes": "144x144",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "icon-152.png",
      "sizes": "152x152",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "icon-384.png",
      "sizes": "384x384",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ]
}

// ========================================
// FICHIER 2 : service-worker.js
// ========================================
const CACHE_NAME = 'fftt-simulator-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json'
];

// Installation du Service Worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Cache ouvert');
        return cache.addAll(urlsToCache);
      })
  );
  self.skipWaiting();
});

// Activation du Service Worker
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Suppression ancien cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

// Stratégie : Cache First, puis Network
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Cache hit - retourner la réponse du cache
        if (response) {
          return response;
        }

        // Cloner la requête
        const fetchRequest = event.request.clone();

        return fetch(fetchRequest).then((response) => {
          // Vérifier si la réponse est valide
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }

          // Cloner la réponse
          const responseToCache = response.clone();

          caches.open(CACHE_NAME)
            .then((cache) => {
              cache.put(event.request, responseToCache);
            });

          return response;
        });
      })
  );
});

// ========================================
// FICHIER 3 : app.js (à extraire du HTML)
// ========================================
// PWA Installation
let deferredPrompt;
const installPrompt = document.getElementById('installPrompt');
const installBtn = document.getElementById('installBtn');

// Enregistrer le Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js')
      .then((registration) => {
        console.log('Service Worker enregistré avec succès:', registration.scope);
      })
      .catch((error) => {
        console.log('Échec de l\'enregistrement du Service Worker:', error);
      });
  });
}

// Gérer l'installation PWA
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installPrompt.classList.remove('hidden');
});

installBtn.addEventListener('click', async () => {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`Résultat de l'installation: ${outcome}`);
    deferredPrompt = null;
    installPrompt.classList.add('hidden');
  }
});

// Détecter si l'app est installée
window.addEventListener('appinstalled', () => {
  console.log('PWA installée avec succès');
  installPrompt.classList.add('hidden');
});

// FFTT Grid
const ffttGrid = [
  { min: 0, max: 24, vn: 6, dn: -5, va: 6, da: -5 },
  { min: 25, max: 49, vn: 5.5, dn: -4.5, va: 7, da: -6 },
  { min: 50, max: 99, vn: 5, dn: -4, va: 8, da: -7 },
  { min: 100, max: 149, vn: 4, dn: -3, va: 10, da: -8 },
  { min: 150, max: 199, vn: 3, dn: -2, va: 13, da: -10 },
  { min: 200, max: 299, vn: 2, dn: -1, va: 17, da: -12.5 },
  { min: 300, max: 399, vn: 1, dn: -0.5, va: 22, da: -16 },
  { min: 400, max: 499, vn: 0.5, dn: 0, va: 28, da: -20 },
  { min: 500, max: Infinity, vn: 0, dn: 0, va: 40, da: -29 }
];

function getPointsChange(playerPts, opponentPts, isVictory) {
  const diff = Math.abs(playerPts - opponentPts);
  const isNormal = (isVictory && playerPts > opponentPts) || (!isVictory && playerPts < opponentPts);
  
  const row = ffttGrid.find(r => diff >= r.min && diff <= r.max);
  
  if (isVictory) {
    return isNormal ? row.vn : row.va;
  } else {
    return isNormal ? row.dn : row.da;
  }
}

function savePlayer() {
  const name = document.getElementById('setupName').value.trim();
  const points = parseFloat(document.getElementById('setupPoints').value);
  
  if (name && !isNaN(points) && points >= 0) {
    const player = { name, points };
    localStorage.setItem('ttPlayer', JSON.stringify(player));
    loadApp();
  } else {
    alert('Veuillez remplir tous les champs correctement');
  }
}

function loadApp() {
  const saved = JSON.parse(localStorage.getItem('ttPlayer') || '{}');
  
  if (saved.name && saved.points !== undefined) {
    document.getElementById('setupScreen').classList.add('hidden');
    document.getElementById('mainApp').classList.remove('hidden');
    
    document.getElementById('playerName').textContent = saved.name;
    document.getElementById('playerPoints').textContent = saved.points.toFixed(1);
    document.getElementById('playerAvatar').textContent = saved.name.charAt(0).toUpperCase();
    
    loadHistory();
  }
}

function resetPlayer() {
  if (confirm('Voulez-vous vraiment réinitialiser toutes les données ?')) {
    localStorage.removeItem('ttPlayer');
    localStorage.removeItem('ttHistory');
    document.getElementById('setupScreen').classList.remove('hidden');
    document.getElementById('mainApp').classList.add('hidden');
    document.getElementById('setupName').value = '';
    document.getElementById('setupPoints').value = '';
  }
}

function simulateMatch(isVictory) {
  const player = JSON.parse(localStorage.getItem('ttPlayer'));
  const oppPts = parseFloat(document.getElementById('opponentPoints').value);
  
  if (isNaN(oppPts) || oppPts < 0) {
    alert('Veuillez entrer des points valides pour l\'adversaire');
    return;
  }

  const playerPts = player.points;
  const change = getPointsChange(playerPts, oppPts, isVictory);
  const newPoints = Math.max(0, playerPts + change);
  
  const diff = Math.abs(playerPts - oppPts);
  const isNormal = (isVictory && playerPts > oppPts) || (!isVictory && playerPts < oppPts);
  
  let resultType = '';
  if (isVictory) {
    resultType = isNormal ? 'Victoire normale' : 'Victoire anormale';
  } else {
    resultType = isNormal ? 'Défaite normale' : 'Défaite anormale';
  }

  const entry = {
    date: new Date().toLocaleString('fr-FR'),
    playerPts,
    oppPts,
    diff,
    result: isVictory ? 'Victoire' : 'Défaite',
    resultType,
    change,
    newPoints
  };

  // Save history
  const history = JSON.parse(localStorage.getItem('ttHistory') || '[]');
  history.unshift(entry);
  localStorage.setItem('ttHistory', JSON.stringify(history.slice(0, 20)));

  // Update player
  player.points = newPoints;
  localStorage.setItem('ttPlayer', JSON.stringify(player));

  // Update UI
  document.getElementById('playerPoints').textContent = newPoints.toFixed(1);
  document.getElementById('opponentPoints').value = '';
  
  const resultBox = document.getElementById('resultBox');
  const resultText = document.getElementById('resultText');
  resultText.textContent = `${resultType} : ${change > 0 ? '+' : ''}${change} pts`;
  resultBox.classList.remove('hidden');

  loadHistory();
}

function loadHistory() {
  const history = JSON.parse(localStorage.getItem('ttHistory') || '[]');
  const container = document.getElementById('historyContainer');
  const card = document.getElementById('historyCard');
  
  if (history.length === 0) {
    card.classList.add('hidden');
    return;
  }
  
  card.classList.remove('hidden');
  container.innerHTML = history.map(entry => `
    <div class="history-item">
      <div class="history-header">
        <span class="history-date">${entry.date}</span>
        <span class="badge ${entry.result === 'Victoire' ? 'badge-success' : 'badge-danger'}">
          ${entry.result}
        </span>
      </div>
      <p class="history-details">
        ${entry.playerPts} pts vs ${entry.oppPts} pts (écart: ${entry.diff})
      </p>
      <p class="history-details">${entry.resultType}</p>
      <p class="history-change ${entry.change >= 0 ? 'positive' : 'negative'}">
        ${entry.change > 0 ? '+' : ''}${entry.change} pts → ${entry.newPoints} pts
      </p>
    </div>
  `).join('');
}

// Initialize
loadApp();