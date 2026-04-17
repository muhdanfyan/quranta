const API_BASE = 'https://equran.id/api/v2/surat';

let allSurahs = [];
let filteredSurahs = [];
let currentAudio = null;
let isPlaying = false;
let currentQari = localStorage.getItem('selected_qari') || '05'; // Default to Mishary Rashid
let lastPlayedSurah = null;

// DOM Elements
const surahListContainer = document.getElementById('surah-list');
const surahDetailSection = document.getElementById('surah-detail');
const surahListSection = document.getElementById('surah-list-section');
const detailContent = document.getElementById('detail-content');
const searchInput = document.getElementById('surah-search');
const qariSelect = document.getElementById('qari-select');
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const audioPlayer = document.getElementById('audio-element');
const playerContainer = document.getElementById('player');
const playPauseBtn = document.getElementById('play-pause');
const playIcon = document.getElementById('play-icon');

// Initialize Theme
const currentTheme = localStorage.getItem('theme') || 'dark';
if (currentTheme === 'light') {
    document.body.classList.add('light-theme');
    themeIcon.setAttribute('data-lucide', 'sun');
}

themeToggle.onclick = () => {
    document.body.classList.toggle('light-theme');
    const isLight = document.body.classList.contains('light-theme');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    themeIcon.setAttribute('data-lucide', isLight ? 'sun' : 'moon');
    lucide.createIcons();
};

// Initialize Qari Selector
qariSelect.value = currentQari;
qariSelect.onchange = (e) => {
    currentQari = e.target.value;
    localStorage.setItem('selected_qari', currentQari);
    
    // If a surah detail is open, re-render to update audio links
    const currentSurahData = localStorage.getItem('current_opened_surah');
    if (currentSurahData && surahDetailSection.style.display === 'block') {
        renderSurahDetail(JSON.parse(currentSurahData));
    }
};

// Fetch all surahs
async function fetchSurahs() {
    try {
        const response = await fetch(API_BASE);
        const data = await response.json();
        allSurahs = data.data;
        filteredSurahs = [...allSurahs];
        renderSurahList();
    } catch (error) {
        console.error('Error fetching surahs:', error);
        surahListContainer.innerHTML = `<p style="text-align:center; grid-column: 1/-1;">Gagal memuat data. Silakan coba lagi.</p>`;
    }
}

// Render the list of surahs
function renderSurahList() {
    surahListContainer.innerHTML = '';
    
    if (filteredSurahs.length === 0) {
        surahListContainer.innerHTML = `<p style="text-align:center; grid-column: 1/-1;">Surah tidak ditemukan.</p>`;
        return;
    }

    filteredSurahs.forEach(surah => {
        const card = document.createElement('div');
        card.className = 'surah-card glass';
        card.innerHTML = `
            <div class="surah-number"><span>${surah.nomor}</span></div>
            <div class="surah-info">
                <div class="surah-name-id">${surah.namaLatin}</div>
                <div class="surah-desc">${surah.tempatTurun} • ${surah.jumlahAyat} Ayat</div>
            </div>
            <div class="surah-name-ar">${surah.nama}</div>
        `;
        card.onclick = () => openSurah(surah.nomor);
        surahListContainer.appendChild(card);
    });
}

// Open Surah Detail
async function openSurah(nomor) {
    // Show loading or transition
    surahListSection.style.display = 'none';
    surahDetailSection.style.display = 'block';
    window.scrollTo(0, 0);
    
    detailContent.innerHTML = `<div style="text-align: center; padding: 4rem;"><p>Memuat ayat-ayat...</p></div>`;

    try {
        const response = await fetch(`${API_BASE}/${nomor}`);
        const data = await response.json();
        const surah = data.data;
        
        // Save state for re-rendering
        localStorage.setItem('current_opened_surah', JSON.stringify(surah));
        
        // Save last read
        localStorage.setItem('last_read_surah', JSON.stringify({
            nomor: surah.nomor,
            nama: surah.namaLatin
        }));

        renderSurahDetail(surah);
    } catch (error) {
        console.error('Error fetching surah detail:', error);
        detailContent.innerHTML = `<p>Gagal memuat ayat. </p><button class="action-btn" onclick="goBack()">Kembali</button>`;
    }
}

function renderSurahDetail(surah) {
    let versesHtml = surah.ayat.map(ayat => `
        <div class="verse-item glass" id="verse-${ayat.nomorAyat}">
            <div class="arabic-text">${ayat.teksArab}</div>
            <div class="translation-text"><strong>${ayat.nomorAyat}.</strong> ${ayat.teksIndonesia}</div>
            <div class="verse-actions">
                <button class="action-btn" onclick="playVerseAudio('${ayat.audio[currentQari]}', '${surah.namaLatin}', ${ayat.nomorAyat})">
                    Putar Audio
                </button>
            </div>
        </div>
    `).join('');

    detailContent.innerHTML = `
        <div class="detail-header glass">
            <button class="back-btn" onclick="goBack()">← Kembali</button>
            <h2 style="font-size: 2.5rem; margin-bottom: 0.5rem;">${surah.namaLatin}</h2>
            <p>${surah.arti} • ${surah.tempatTurun} • ${surah.jumlahAyat} Ayat</p>
            <div style="margin-top: 1rem;">
                <button class="action-btn" style="background: var(--primary-color); color: var(--bg-color);" onclick="playSurahAudio('${surah.audioFull[currentQari]}', '${surah.namaLatin}')">
                    Putar Seluruh Surah
                </button>
            </div>
        </div>
        <div class="verses-container">
            ${versesHtml}
        </div>
    `;
}

function goBack() {
    surahDetailSection.style.display = 'none';
    surahListSection.style.display = 'block';
}

// Audio Functions
function playVerseAudio(url, surahName, verseNum) {
    playAudio(url, surahName, `Ayat ${verseNum}`);
}

function playSurahAudio(url, surahName) {
    playAudio(url, surahName, `Seluruh Surah`);
}

function playAudio(url, title, subtitle) {
    if (audioPlayer.src !== url) {
        audioPlayer.src = url;
    }
    
    document.getElementById('player-title').innerText = title;
    document.getElementById('player-subtitle').innerText = subtitle;
    
    playerContainer.classList.add('active');
    audioPlayer.play();
    isPlaying = true;
    updatePlayIcon();
}

playPauseBtn.onclick = () => {
    if (isPlaying) {
        audioPlayer.pause();
        isPlaying = false;
    } else {
        audioPlayer.play();
        isPlaying = true;
    }
    updatePlayIcon();
};

function updatePlayIcon() {
    if (isPlaying) {
        playIcon.setAttribute('data-lucide', 'pause');
    } else {
        playIcon.setAttribute('data-lucide', 'play');
    }
    lucide.createIcons();
}

audioPlayer.onended = () => {
    isPlaying = false;
    updatePlayIcon();
};

// Search Logic
searchInput.oninput = (e) => {
    const query = e.target.value.toLowerCase();
    filteredSurahs = allSurahs.filter(s => 
        s.namaLatin.toLowerCase().includes(query) || 
        s.nomor.toString().includes(query) ||
        s.arti.toLowerCase().includes(query)
    );
    renderSurahList();
};

// Initialize
fetchSurahs();

// Check Last Read on start
window.onload = () => {
    const lastRead = localStorage.getItem('last_read_surah');
    if (lastRead) {
        const data = JSON.parse(lastRead);
        console.log('Terakhir dibaca:', data.nama);
        // We could show a "Resume" toast here
    }
};
