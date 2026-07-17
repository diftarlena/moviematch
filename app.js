// ===================================
// API KEY & KONFIGURASI GLOBAL
// ===================================
const TMDB_API_KEY = "2ccdbf4ad31bdcf48c138529f82cdcfe";
const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500";

// ===================================
// GENRE MAPPING
// ===================================
const GENRE_MAP = {
    'Action': 28,
    'Comedy': 35,
    'Drama': 18,
    'Sci-Fi': 878,
    'Animation': 16,
    'Family': 10751,
    'Thriller': 53,
    'Crime': 80,
    'Romance': 10749,
    'Horror': 27,
    'Adventure': 12
};

const GENRE_ID_TO_NAME = Object.fromEntries(
    Object.entries(GENRE_MAP).map(([name, id]) => [id, name])
);

// ===================================
// OOP: CLASS USER & MOVIE
// ===================================

// ENCAPSULATION - User Class
class User {
    #name;
    #age;

    constructor(name, age) {
        this.#name = name;
        this.age = age; // Memanggil Setter
    }

    get name() {
        return this.#name;
    }

    get age() {
        return this.#age;
    }

    set age(newAge) {
        const ageInt = parseInt(newAge);
        if (isNaN(ageInt) || ageInt < 1 || ageInt > 120) {
            throw new Error("Usia harus di antara 1 dan 120 tahun.");
        }
        this.#age = ageInt;
    }

    // Method untuk cek kesesuaian usia
    isAgeAppropriate(movie) {
        const age = this.#age;
        
        // Check adult content
        if (movie.adult && age < 18) return false;
        
        // Check based on genres
        if (movie.genre_ids) {
            const hasHorror = movie.genre_ids.includes(27);
            const hasAdultThemes = movie.genre_ids.includes(80) || movie.genre_ids.includes(53);
            
            if (hasHorror && age < 17) return false;
            if (hasAdultThemes && age < 13) return false;
        }
        
        return true;
    }

    getAgeRating() {
        if (this.#age < 13) return 'SU';
        if (this.#age < 17) return '13+';
        if (this.#age < 21) return '17+';
        return '21+';
    }
}

// ===================================
// INHERITANCE - Movie Classes
// ===================================

// Base Movie Class (Parent)
class Movie {
    constructor(data) {
        this.data = data;
    }

    // POLYMORPHISM - Base calculation method
    calculateMatchScore(criteria, user) {
        let score = 0;

        // Genre matching (30 points)
        if (criteria.genres.length === 0) {
            score += 30;
        } else {
            const genreIds = criteria.genres.map(g => GENRE_MAP[g]).filter(Boolean);
            const hasMatch = genreIds.some(id => this.data.genre_ids.includes(id));
            if (hasMatch) score += 30;
        }

        // Rating matching (25 points)
        const rating = this.data.vote_average;
        if (rating >= criteria.minRating) {
            score += 25;
        }

        // Popularity bonus (10 points)
        if (this.data.popularity > 100) {
            score += 10;
        }

        // Year matching (10 points)
        const year = this.data.release_date ? 
            parseInt(this.data.release_date.split('-')[0]) : 0;
        if (year >= criteria.yearMin && year <= criteria.yearMax) {
            score += 10;
        }

        // Age appropriateness (20 points)
        if (!user.isAgeAppropriate(this.data)) {
            return 0; // Not appropriate at all
        }
        score += 20;

        return score;
    }

    getReleaseYear() {
        return this.data.release_date ? 
            this.data.release_date.split('-')[0] : 'N/A';
    }

    getPosterUrl() {
        return this.data.poster_path ? 
            TMDB_IMAGE_BASE + this.data.poster_path : 
            'https://via.placeholder.com/100x150?text=No+Poster';
    }

    getGenreNames() {
        return this.data.genre_ids.map(id => GENRE_ID_TO_NAME[id] || 'Unknown').filter(Boolean);
    }
}

// INHERITANCE - ActionMovie extends Movie
class ActionMovie extends Movie {
    // POLYMORPHISM - Override parent method
    calculateMatchScore(criteria, user) {
        let score = super.calculateMatchScore(criteria, user);
        if (score === 0) return 0;

        // Bonus for excited mood
        if (criteria.mood === 'excited') {
            score += 15;
        }

        return Math.min(score, 100);
    }
}

// INHERITANCE - ComedyMovie extends Movie
class ComedyMovie extends Movie {
    // POLYMORPHISM - Override parent method
    calculateMatchScore(criteria, user) {
        let score = super.calculateMatchScore(criteria, user);
        if (score === 0) return 0;

        // Bonus for happy mood
        if (criteria.mood === 'happy') {
            score += 15;
        }

        return Math.min(score, 100);
    }
}

// INHERITANCE - DramaMovie extends Movie
class DramaMovie extends Movie {
    // POLYMORPHISM - Override parent method
    calculateMatchScore(criteria, user) {
        let score = super.calculateMatchScore(criteria, user);
        if (score === 0) return 0;

        // Bonus for thoughtful mood
        if (criteria.mood === 'thoughtful') {
            score += 15;
        }

        return Math.min(score, 100);
    }
}

// INHERITANCE - FamilyMovie extends Movie
class FamilyMovie extends Movie {
    // POLYMORPHISM - Override parent method
    calculateMatchScore(criteria, user) {
        let score = super.calculateMatchScore(criteria, user);
        if (score === 0) return 0;

        // High bonus for family mood
        if (criteria.mood === 'family') {
            score += 20;
        }

        return Math.min(score, 100);
    }
}

// ===================================
// ABSTRACTION - Factory Pattern
// ===================================

function createMovieInstance(movieData) {
    // Determine movie type based on genres
    if (movieData.genre_ids.includes(28)) {
        return new ActionMovie(movieData);
    } else if (movieData.genre_ids.includes(35)) {
        return new ComedyMovie(movieData);
    } else if (movieData.genre_ids.includes(18)) {
        return new DramaMovie(movieData);
    } else if (movieData.genre_ids.includes(10751) || movieData.genre_ids.includes(16)) {
        return new FamilyMovie(movieData);
    }
    return new Movie(movieData);
}

// ===================================
// GLOBAL STATE
// ===================================

let currentUser = null;
let filterCriteria = {
    genres: [],
    minRating: 7.0,
    maxDuration: 180,
    yearMin: 2000,
    yearMax: 2024,
    mood: ''
};

const allGenres = ['Action', 'Comedy', 'Drama', 'Sci-Fi', 'Animation', 'Family', 'Thriller', 'Crime', 'Romance', 'Horror', 'Adventure'];
const allMoods = [
    { id: 'happy', label: 'Happy', icon: '😊' },
    { id: 'excited', label: 'Excited', icon: '🔥' },
    { id: 'thoughtful', label: 'Thoughtful', icon: '🤔' },
    { id: 'family', label: 'Family', icon: '👨‍👩‍👧‍👦' }
];

// ===================================
// UI INITIALIZATION
// ===================================

function initUI() {
    // Initialize genres
    const genreGrid = document.getElementById('genreGrid');
    allGenres.forEach(genre => {
        const btn = document.createElement('button');
        btn.className = 'genre-btn';
        btn.textContent = genre;
        btn.onclick = () => toggleGenre(genre, btn);
        genreGrid.appendChild(btn);
    });

    // Initialize moods
    const moodGrid = document.getElementById('moodGrid');
    allMoods.forEach(mood => {
        const btn = document.createElement('button');
        btn.className = 'mood-btn';
        btn.innerHTML = `${mood.icon}<br>${mood.label}`;
        btn.onclick = () => selectMood(mood.id, btn);
        moodGrid.appendChild(btn);
    });

    // Initialize sliders
    const ratingSlider = document.getElementById('ratingSlider');
    const durationSlider = document.getElementById('durationSlider');
    const yearMinSlider = document.getElementById('yearMinSlider');
    const yearMaxSlider = document.getElementById('yearMaxSlider');

    ratingSlider.oninput = function() {
        document.getElementById('ratingValue').textContent = this.value;
        filterCriteria.minRating = parseFloat(this.value);
    };

    durationSlider.oninput = function() {
        document.getElementById('durationValue').textContent = this.value + ' menit';
        filterCriteria.maxDuration = parseInt(this.value);
    };

    yearMinSlider.oninput = function() {
        const min = parseInt(this.value);
        const max = parseInt(yearMaxSlider.value);
        if (min <= max) {
            filterCriteria.yearMin = min;
            updateYearDisplay();
        }
    };

    yearMaxSlider.oninput = function() {
        const min = parseInt(yearMinSlider.value);
        const max = parseInt(this.value);
        if (max >= min) {
            filterCriteria.yearMax = max;
            updateYearDisplay();
        }
    };

    updateYearDisplay();
}

function updateYearDisplay() {
    document.getElementById('yearValue').textContent = 
        `${filterCriteria.yearMin} - ${filterCriteria.yearMax}`;
}

// ===================================
// EVENT HANDLERS
// ===================================

function toggleGenre(genre, btn) {
    const index = filterCriteria.genres.indexOf(genre);
    if (index > -1) {
        filterCriteria.genres.splice(index, 1);
        btn.classList.remove('active');
    } else {
        filterCriteria.genres.push(genre);
        btn.classList.add('active');
    }
}

function selectMood(moodId, btn) {
    // Remove active from all mood buttons
    document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
    
    if (filterCriteria.mood === moodId) {
        filterCriteria.mood = '';
    } else {
        filterCriteria.mood = moodId;
        btn.classList.add('active');
    }
}

function startCriteria() {
    const name = document.getElementById('userName').value.trim();
    const age = parseInt(document.getElementById('userAge').value);

    if (!name || !age || age < 1) {
        alert('Mohon isi nama dan usia dengan benar!');
        return;
    }

    try {
        // Create User instance (OOP - Encapsulation)
        currentUser = new User(name, age);
        
        document.getElementById('displayName').textContent = name;
        showScreen('criteriaScreen');
    } catch (error) {
        alert('Login Gagal: ' + error.message);
    }
}

function backToWelcome() {
    showScreen('welcomeScreen');
}

function backToCriteria() {
    showScreen('criteriaScreen');
}

function resetApp() {
    // Reset form
    document.getElementById('userName').value = '';
    document.getElementById('userAge').value = '';
    
    // Reset criteria
    filterCriteria = {
        genres: [],
        minRating: 7.0,
        maxDuration: 180,
        yearMin: 2000,
        yearMax: 2024,
        mood: ''
    };
    
    // Reset sliders
    document.getElementById('ratingSlider').value = 7;
    document.getElementById('ratingValue').textContent = '7.0';
    document.getElementById('durationSlider').value = 180;
    document.getElementById('durationValue').textContent = '180 menit';
    document.getElementById('yearMinSlider').value = 2000;
    document.getElementById('yearMaxSlider').value = 2024;
    updateYearDisplay();
    
    // Reset buttons
    document.querySelectorAll('.genre-btn, .mood-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    showScreen('welcomeScreen');
}

// ===================================
// TMDB API FUNCTIONS
// ===================================

async function fetchMoviesFromTMDB(criteria) {
    try {
        // Build genre filter
        const genreIds = criteria.genres.map(g => GENRE_MAP[g]).filter(Boolean);
        const genreParam = genreIds.length > 0 ? `&with_genres=${genreIds.join(',')}` : '';

        let allMovies = [];

        // Fetch multiple pages for more variety
        for (let page = 1; page <= 3; page++) {
            const url = `${TMDB_BASE_URL}/discover/movie?api_key=${TMDB_API_KEY}&language=id-ID&sort_by=popularity.desc&include_adult=false&vote_count.gte=100&vote_average.gte=${criteria.minRating}&primary_release_date.gte=${criteria.yearMin}-01-01&primary_release_date.lte=${criteria.yearMax}-12-31${genreParam}&page=${page}`;

            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.results) {
                allMovies = allMovies.concat(data.results);
            }
        }

        return allMovies;
    } catch (error) {
        console.error('Error fetching from TMDB:', error);
        alert('Gagal mengambil data film. Periksa koneksi internet dan API Key Anda.');
        return [];
    }
}

// ===================================
// RECOMMENDATION ENGINE
// ===================================

async function getRecommendations() {
    showScreen('resultsScreen');
    
    document.getElementById('resultName').textContent = currentUser.name;
    document.getElementById('loadingIndicator').classList.remove('hidden');
    document.getElementById('movieGrid').innerHTML = '';
    document.getElementById('noResults').classList.add('hidden');
    document.getElementById('resultButtons').style.display = 'none';

    try {
        // Fetch movies from TMDB API
        const moviesData = await fetchMoviesFromTMDB(filterCriteria);
        
        if (moviesData.length === 0) {
            showNoResults();
            return;
        }

        // Create movie instances with OOP (Factory Pattern + Inheritance)
        const movieInstances = moviesData.map(data => createMovieInstance(data));
        
        // Calculate scores using POLYMORPHISM
        const scoredMovies = movieInstances.map(movie => ({
            movie: movie,
            score: movie.calculateMatchScore(filterCriteria, currentUser)
        }));

        // Filter and sort
        const filteredMovies = scoredMovies
            .filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 10); // Top 10 recommendations

        if (filteredMovies.length === 0) {
            showNoResults();
            return;
        }

        // Display results
        displayMovies(filteredMovies);
        
    } catch (error) {
        console.error('Error getting recommendations:', error);
        alert('Terjadi kesalahan saat mencari rekomendasi.');
        showNoResults();
    }
}

function displayMovies(scoredMovies) {
    document.getElementById('loadingIndicator').classList.add('hidden');
    document.getElementById('resultCount').textContent = 
        `Ditemukan ${scoredMovies.length} film yang cocok untukmu!`;
    
    const movieGrid = document.getElementById('movieGrid');
    movieGrid.innerHTML = '';

    scoredMovies.forEach((item, index) => {
        const movie = item.movie;
        const score = item.score;
        const data = movie.data;

        const card = document.createElement('div');
        card.className = 'movie-card';
        
        card.innerHTML = `
            <div class="movie-header">
                <img src="${movie.getPosterUrl()}" alt="${data.title}" class="movie-poster">
                <div class="movie-info">
                    <div class="movie-title-row">
                        <h3 class="movie-title">${data.title}</h3>
                        <span class="rank-badge">#${index + 1}</span>
                    </div>
                    
                    <div class="genre-tags">
                        ${movie.getGenreNames().map(g => `<span class="genre-tag">${g}</span>`).join('')}
                    </div>

                    <p class="movie-description">
                        ${data.overview || 'Deskripsi tidak tersedia.'}
                    </p>

                    <div class="movie-stats">
                        <div class="stat-item">
                            <span class="stat-icon">⭐</span>
                            <span>${data.vote_average.toFixed(1)}/10</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-icon">📅</span>
                            <span>${movie.getReleaseYear()}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-icon">🎫</span>
                            <span>${currentUser.getAgeRating()}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-icon">🔥</span>
                            <span>${data.popularity.toFixed(0)}</span>
                        </div>
                    </div>

                    <div class="match-score">
                        <div class="match-score-label">Match Score:</div>
                        <div class="progress-bar-container">
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: ${score}%"></div>
                            </div>
                            <span class="progress-text">${score}%</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        movieGrid.appendChild(card);
    });

    document.getElementById('resultButtons').style.display = 'grid';
}

function showNoResults() {
    document.getElementById('loadingIndicator').classList.add('hidden');
    document.getElementById('noResults').classList.remove('hidden');
    document.getElementById('resultButtons').style.display = 'grid';
    document.getElementById('resultCount').textContent = '';
}

// ===================================
// UTILITY FUNCTIONS
// ===================================

function showScreen(screenId) {
    document.querySelectorAll('.welcome-screen, .criteria-screen, .results-screen').forEach(screen => {
        screen.classList.add('hidden');
    });
    document.getElementById(screenId).classList.remove('hidden');
}

// ===================================
// INITIALIZE APP
// ===================================

document.addEventListener('DOMContentLoaded', function() {
    initUI();
    console.log('🎬 MovieMatch initialized successfully!');
    console.log('📚 OOP Concepts: Encapsulation, Inheritance, Polymorphism, Abstraction');
    console.log('🔗 TMDB API integrated with key from app.js');
});