// script.js

document.addEventListener('DOMContentLoaded', () => {

    // --- API Configuration ---
    const baseUrl = 'https://gateway.marvel.com/v1/public';
    
    const marvelKeys = "ts=1670913383902&apikey=edc9531ea872c74a2855ed93a5903229&hash=bbb581dcf34e4752243b361daa960fb1";
    const characterListContainer = document.getElementById('character-list');
    const characterDetailsContainer = document.getElementById('character-details');
    const searchInput = document.getElementById('searchInput');
    const searchButton = document.getElementById('searchButton');
    const favoritesButton = document.getElementById('favoritesButton');
    const homeButton = document.getElementById('homeButton');
    const loadingIndicator = document.getElementById('loading');

    // Pagination elements
    const prevButton = document.getElementById('prevButton');
    const nextButton = document.getElementById('nextButton');
    const pageNumberSpan = document.getElementById('page-number');
    const PAGE_LIMIT = 16;
    let currentPage = 0;

    let isShowingFavorites = false;

    // --- Utility Functions ---
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js';
    script.onload = () => {
        fetchCharacters();
    };
    document.head.appendChild(script);

    const generateHash = (ts, privateKey, publicKey) => {
        const md5 = (s) => CryptoJS.MD5(s).toString();
        return md5(ts + privateKey + publicKey);
    };

    // Debounce function to limit how often a function can be called
    const debounce = (func, delay) => {
        let timeoutId;
        return (...args) => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
                func.apply(this, args);
            }, delay);
        };
    };

    const toggleLoading = (isLoading) => {
        loadingIndicator.classList.toggle('loading--hidden', !isLoading);
    };

    const saveFavoritesToLocalStorage = (favorites) => {
        localStorage.setItem('marvelFavorites', JSON.stringify(favorites));
    };

    const getFavoritesFromLocalStorage = () => {
        const favorites = localStorage.getItem('marvelFavorites');
        return favorites ? JSON.parse(favorites) : {};
    };

    const updatePaginationButtons = () => {
        prevButton.disabled = currentPage === 0;
        pageNumberSpan.textContent = `Page ${currentPage + 1}`;
    };

    // --- View Switching ---
    const showCharacterList = () => {
        characterDetailsContainer.classList.add('character-details--hidden');
        characterListContainer.classList.remove('character-details--hidden');
    };

    const showCharacterDetails = () => {
        characterListContainer.classList.add('character-details--hidden');
        characterDetailsContainer.classList.remove('character-details--hidden');
    };

    // --- API Calling ---
    const fetchCharacters = async (searchTerm = '', page = 0) => {
        toggleLoading(true);
        showCharacterList();

        currentPage = page;
        const offset = currentPage * PAGE_LIMIT;

        let url = `${baseUrl}/characters?limit=${PAGE_LIMIT}&offset=${offset}&${marvelKeys}`;
        if (searchTerm) {
            url = `${baseUrl}/characters?limit=${PAGE_LIMIT}&offset=${offset}&nameStartsWith=${searchTerm}&${marvelKeys}`;
        }

        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            displayCharacters(data.data.results);
            updatePaginationButtons();
        } catch (error) {
            console.error('Failed to fetch characters:', error);
            displayError('Failed to load characters. Please check your API keys and network connection.');
        } finally {
            toggleLoading(false);
        }
    };
    
    const fetchCharacterDetails = async (characterId) => {
        toggleLoading(true);
        showCharacterDetails();

        const url = `${baseUrl}/characters/${characterId}?${marvelKeys}`;

        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            displayCharacterDetails(data.data.results[0]);
        } catch (error) {
            console.error('Failed to fetch character details:', error);
            displayError('Failed to load character details.');
            showCharacterList();
        } finally {
            toggleLoading(false);
        }
    };

    // --- Display Functions ---
    const displayCharacters = (characters) => {
        characterListContainer.innerHTML = '';
        const favorites = getFavoritesFromLocalStorage();

        if (characters.length === 0) {
            characterListContainer.innerHTML = `<p class="character-list__message">No characters found.</p>`;
            return;
        }
        
        characters.forEach(character => {
            const isFavorite = !!favorites[character.id];
            const thumbnailUrl = `${character.thumbnail.path}.${character.thumbnail.extension}`;
            
            const card = document.createElement('div');
            card.className = `character-card ${isFavorite ? 'character-card--favorite' : ''}`;
            card.innerHTML = `
                <img src="${thumbnailUrl}" alt="${character.name}" class="character-card__image">
                <div class="character-card__footer">
                    <h3 class="character-card__name">${character.name}</h3>
                </div>
                <button class="character-card__favorite-button">
                    <svg class="character-card__favorite-icon ${isFavorite ? 'character-card__favorite-icon--selected' : ''}" fill="currentColor" viewBox="0 0 20 20">
                        <path fill-rule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clip-rule="evenodd"></path>
                    </svg>
                </button>
            `;
            
            // Add event listener for details
            const detailsLink = document.createElement('a');
            detailsLink.href = "#";
            detailsLink.onclick = (e) => {
                e.preventDefault();
                fetchCharacterDetails(character.id);
            };
            detailsLink.append(card);
            characterListContainer.appendChild(detailsLink);

            // Add event listener for favorite button
            const favButton = card.querySelector('.character-card__favorite-button');
            favButton.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleFavorite(character, card);
            };
        });
    };

    const displayCharacterDetails = (character) => {
        const detailImage = document.getElementById('detail-image');
        const detailName = document.getElementById('detail-name');
        const comicsList = document.getElementById('comics-list');

        const thumbnailUrl = `${character.thumbnail.path}.${character.thumbnail.extension}`;
        detailImage.src = thumbnailUrl;
        detailImage.alt = character.name;
        detailName.textContent = character.name;

        comicsList.innerHTML = '';
        if (character.comics.items.length > 0) {
            character.comics.items.forEach(comic => {
                const li = document.createElement('li');
                li.textContent = comic.name;
                comicsList.appendChild(li);
            });
        } else {
            comicsList.innerHTML = `<p class="character-details__comics-list--message">No comics found for this character.</p>`;
        }
    };

    const displayFavorites = () => {
        isShowingFavorites = true;
        const favorites = getFavoritesFromLocalStorage();
        const favoriteCharacters = Object.values(favorites);
        
        characterListContainer.innerHTML = '';

        if (favoriteCharacters.length === 0) {
            characterListContainer.innerHTML = `<p class="character-list__message">You have no favorite characters.</p>`;
            return;
        }
        
        favoriteCharacters.forEach(character => {
            const card = document.createElement('div');
            card.className = `character-card character-card--favorite`;
            card.innerHTML = `
                <img src="${character.thumbnail}" alt="${character.name}" class="character-card__image">
                <div class="character-card__footer">
                    <h3 class="character-card__name">${character.name}</h3>
                </div>
                <button class="character-card__favorite-button">
                    <svg class="character-card__favorite-icon character-card__favorite-icon--selected" fill="currentColor" viewBox="0 0 20 20">
                        <path fill-rule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clip-rule="evenodd"></path>
                    </svg>
                </button>
            `;

            // Add event listener for details
            const detailsLink = document.createElement('a');
            detailsLink.href = "#";
            detailsLink.onclick = (e) => {
                e.preventDefault();
                fetchCharacterDetails(character.id);
            };
            detailsLink.append(card);
            characterListContainer.appendChild(detailsLink);

            // Add event listener for favorite button
            const favButton = card.querySelector('.character-card__favorite-button');
            favButton.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleFavorite(character, card);
            };
        });
    };

    const displayError = (message) => {
        characterListContainer.innerHTML = `<p class="character-list__message">${message}</p>`;
    };

    // --- Favorite Logic ---
    const toggleFavorite = (character, card) => {
        const favorites = getFavoritesFromLocalStorage();
        const favButtonIcon = card.querySelector('.character-card__favorite-icon');
        const thumbnailUrl = `${character.thumbnail.path}.${character.thumbnail.extension}`;
        
        if (favorites[character.id]) {
            delete favorites[character.id];
            favButtonIcon.classList.remove('character-card__favorite-icon--selected');
            card.classList.remove('character-card--favorite');
            if (isShowingFavorites) {
                 card.closest('a').remove(); 
            }
        } else {
            favorites[character.id] = {
                id: character.id,
                name: character.name,
                thumbnail: thumbnailUrl
            };
            favButtonIcon.classList.add('character-card__favorite-icon--selected');
            card.classList.add('character-card--favorite');
        }
        saveFavoritesToLocalStorage(favorites);
    };

    // --- Event Listeners ---
    // Debounce the search input to prevent excessive API calls while typing
    const debouncedSearch = debounce((searchTerm) => {
        isShowingFavorites = false;
        fetchCharacters(searchTerm, 0);
    }, 500);

    searchInput.addEventListener('input', (e) => {
        debouncedSearch(e.target.value);
    });

    searchButton.addEventListener('click', () => {
        isShowingFavorites = false;
        fetchCharacters(searchInput.value, 0); 
    });

    favoritesButton.addEventListener('click', () => {
        displayFavorites();
        showCharacterList();
    });
    
    homeButton.addEventListener('click', () => {
        isShowingFavorites = false;
        searchInput.value = '';
        fetchCharacters('', 0);
        showCharacterList();
    });

    prevButton.addEventListener('click', () => {
        if (currentPage > 0) {
            fetchCharacters(searchInput.value, currentPage - 1);
        }
    });

    nextButton.addEventListener('click', () => {
        fetchCharacters(searchInput.value, currentPage + 1);
    });
    
    fetchCharacters();
});
