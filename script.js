// Variable globale pour stocker les albums
let albums = [];
// Variables pour le lecteur audio
let audioPlayer = null;
let isPlaying = false;
// Variables pour le visualiseur audio
let audioContext = null;
let analyser = null;
let dataArray = null;
let bufferLength = null;
let canvas = null;
let canvasContext = null;
let source = null;
let animationId = null;

// Fonction pour charger les albums via AJAX
function chargerAlbums() {
    // Création d'une requête AJAX (XMLHttpRequest)
    const xhr = new XMLHttpRequest();
    
    // Configuration de la requête: GET sur le fichier albums.json
    xhr.open('GET', 'albums.json', true);
    
    // Définir ce qui se passe quand on reçoit la réponse
    xhr.onload = function() {
        if (xhr.status === 200) {
            // Si la requête réussit, on parse le JSON
            albums = JSON.parse(xhr.responseText);
            // On affiche les albums
            afficherAlbums();
        } else {
            // Si erreur, on l'affiche dans la console
            console.error('Erreur de chargement:', xhr.status);
            alert('Erreur lors du chargement des albums. Assurez-vous que albums.json est dans le même dossier.');
        }
    };
    
    // Gérer les erreurs réseau
    xhr.onerror = function() {
        console.error('Erreur réseau');
        alert('Erreur réseau. Assurez-vous d\'ouvrir le fichier via un serveur local (ex: XAMPP).');
    };
    
    // Envoyer la requête
    xhr.send();
}

// Fonction pour afficher tous les albums dans la grille
function afficherAlbums() {
    const grid = document.getElementById('albumsGrid');
    grid.innerHTML = ''; // Vider la grille
    
    // Pour chaque album, créer une carte
    albums.forEach(album => {
        const card = document.createElement('div');
        card.className = 'album-card';
        card.onclick = () => afficherDetails(album.id);
        
        card.innerHTML = `
            <div class="album-cover">
                <img src="${album.cover}" alt="${album.titre}">
            </div>
            <h3>${album.titre}</h3>
            <p class="artiste">${album.artiste}</p>
            <p class="annee">${album.annee}</p>
            <span class="genre-badge">${album.genre}</span>
        `;
        
        grid.appendChild(card);
    });
}

// Fonction pour initialiser le visualiseur audio
function initAudioVisualizer() {
    // Créer le contexte audio si il n'existe pas encore
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 256; // Taille de l'analyse (plus c'est petit, moins il y a de barres)
        
        bufferLength = analyser.frequencyBinCount;
        dataArray = new Uint8Array(bufferLength);
        
        // Connecter l'audio au visualiseur
        if (!source) {
            source = audioContext.createMediaElementSource(audioPlayer);
            source.connect(analyser);
            analyser.connect(audioContext.destination);
        }
    }
    
    // Initialiser le canvas
    canvas = document.getElementById('audioVisualizer');
    canvasContext = canvas.getContext('2d');
    
    // Ajuster la taille du canvas
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
}

// Fonction pour dessiner le visualiseur
function drawVisualizer() {
    if (!isPlaying) {
        // Si la musique est en pause, dessiner des barres statiques
        canvasContext.fillStyle = 'rgba(0, 0, 0, 0.3)';
        canvasContext.fillRect(0, 0, canvas.width, canvas.height);
        
        const barWidth = (canvas.width / bufferLength) * 2.5;
        let x = 0;
        
        for (let i = 0; i < bufferLength; i++) {
            const barHeight = 10;
            const gradient = canvasContext.createLinearGradient(0, canvas.height - barHeight, 0, canvas.height);
            gradient.addColorStop(0, 'rgba(10, 132, 255, 0.3)');
            gradient.addColorStop(1, 'rgba(10, 132, 255, 0.1)');
            
            canvasContext.fillStyle = gradient;
            canvasContext.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
            x += barWidth + 1;
        }
        return;
    }
    
    // Animation pour le visualiseur
    animationId = requestAnimationFrame(drawVisualizer);
    
    // Récupérer les données de fréquence
    analyser.getByteFrequencyData(dataArray);
    
    // Effacer le canvas
    canvasContext.fillStyle = 'rgba(0, 0, 0, 0.3)';
    canvasContext.fillRect(0, 0, canvas.width, canvas.height);
    
    // Dessiner les barres
    const barWidth = (canvas.width / bufferLength) * 2.5;
    let x = 0;
    
    for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height * 0.8;
        
        // Créer un dégradé pour chaque barre (style iOS)
        const gradient = canvasContext.createLinearGradient(0, canvas.height - barHeight, 0, canvas.height);
        gradient.addColorStop(0, 'rgba(10, 132, 255, 0.9)');
        gradient.addColorStop(0.5, 'rgba(64, 156, 255, 0.7)');
        gradient.addColorStop(1, 'rgba(10, 132, 255, 0.5)');
        
        canvasContext.fillStyle = gradient;
        canvasContext.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        
        x += barWidth + 1;
    }
}

// Fonction pour afficher les détails d'un album
function afficherDetails(albumId) {
    // Trouver l'album correspondant
    const album = albums.find(a => a.id === albumId);
    
    if (!album) return;
    
    // Remplir les informations
    document.getElementById('detailsCover').innerHTML = `<img src="${album.cover}" alt="${album.titre}">`;
    document.getElementById('detailsTitre').textContent = album.titre;
    document.getElementById('detailsArtiste').textContent = album.artiste;
    document.getElementById('detailsAnnee').textContent = album.annee;
    document.getElementById('detailsGenre').textContent = album.genre;
    document.getElementById('detailsDescription').textContent = album.description;
    
    // Charger l'audio
    audioPlayer = document.getElementById('audioPlayer');
    audioPlayer.src = album.audio;
    audioPlayer.volume = 0.7;
    
    // Initialiser le visualiseur
    initAudioVisualizer();
    drawVisualizer(); // Dessiner l'état initial
    
    // Réinitialiser le lecteur
    isPlaying = false;
    document.getElementById('playBtn').innerHTML = '<i class="fas fa-play"></i>';
    document.getElementById('progressBar').value = 0;
    
    // Remplir la tracklist
    const tracklistElement = document.getElementById('detailsTracklist');
    tracklistElement.innerHTML = '';
    album.tracklist.forEach(track => {
        const li = document.createElement('li');
        li.textContent = track;
        tracklistElement.appendChild(li);
    });
    
    // Afficher la section de détails
    const detailsSection = document.getElementById('albumDetails');
    detailsSection.classList.add('show');
    
    // Scroller vers les détails
    detailsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    
    // Marquer la carte comme active
    document.querySelectorAll('.album-card').forEach(card => {
        card.classList.remove('active');
    });
    event.currentTarget.classList.add('active');
}

// Fonction pour fermer les détails
function closeDetails() {
    const detailsSection = document.getElementById('albumDetails');
    detailsSection.classList.remove('show');
    
    // Arrêter la musique et le visualiseur
    if (audioPlayer) {
        audioPlayer.pause();
        audioPlayer.currentTime = 0;
        isPlaying = false;
        document.getElementById('playBtn').innerHTML = '<i class="fas fa-play"></i>';
    }
    
    // Arrêter l'animation du visualiseur
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    
    // Retirer la classe active de toutes les cartes
    document.querySelectorAll('.album-card').forEach(card => {
        card.classList.remove('active');
    });
}

// Fonction pour jouer/pause l'audio
function togglePlay() {
    if (!audioPlayer) return;
    
    // Reprendre le contexte audio si il est suspendu (requis par certains navigateurs)
    if (audioContext && audioContext.state === 'suspended') {
        audioContext.resume();
    }
    
    if (isPlaying) {
        audioPlayer.pause();
        document.getElementById('playBtn').innerHTML = '<i class="fas fa-play"></i>';
        isPlaying = false;
    } else {
        audioPlayer.play();
        document.getElementById('playBtn').innerHTML = '<i class="fas fa-pause"></i>';
        isPlaying = true;
        drawVisualizer(); // Démarrer l'animation
    }
}

// Mettre à jour la barre de progression
function setupAudioListeners() {
    audioPlayer = document.getElementById('audioPlayer');
    const progressBar = document.getElementById('progressBar');
    const volumeSlider = document.getElementById('volumeSlider');
    const audioTime = document.getElementById('audioTime');

    // Mise à jour du temps
    audioPlayer.addEventListener('timeupdate', function() {
        const progress = (audioPlayer.currentTime / audioPlayer.duration) * 100;
        progressBar.value = progress;
        
        const currentMin = Math.floor(audioPlayer.currentTime / 60);
        const currentSec = Math.floor(audioPlayer.currentTime % 60);
        const durationMin = Math.floor(audioPlayer.duration / 60);
        const durationSec = Math.floor(audioPlayer.duration % 60);
        
        audioTime.textContent = `${currentMin}:${currentSec.toString().padStart(2, '0')} / ${durationMin}:${durationSec.toString().padStart(2, '0')}`;
    });

    // Changement manuel de la position
    progressBar.addEventListener('input', function() {
        const time = (progressBar.value / 100) * audioPlayer.duration;
        audioPlayer.currentTime = time;
    });

    // Contrôle du volume
    volumeSlider.addEventListener('input', function() {
        audioPlayer.volume = volumeSlider.value / 100;
    });

    // Quand l'audio se termine
    audioPlayer.addEventListener('ended', function() {
        isPlaying = false;
        document.getElementById('playBtn').innerHTML = '<i class="fas fa-play"></i>';
        progressBar.value = 0;
        // Arrêter l'animation du visualiseur
        if (animationId) {
            cancelAnimationFrame(animationId);
        }
        drawVisualizer(); // Redessiner l'état statique
    });
}

// Charger les albums dès que la page est prête
window.onload = function() {
    chargerAlbums();
    setupAudioListeners();
};