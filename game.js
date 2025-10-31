// Global state variables
let gameData;
let gameState = {
    currentCase: null,
    currentLocationId: null,
    currentStep: 0,
    timeLimit: 10
};

// DOM Element References
const gameContainer = document.getElementById('game-container');
const caseSelectionContainer = document.getElementById('case-selection');
const caseBriefingContainer = document.getElementById('case-briefing');
const caseListEl = document.getElementById('case-list');

const locationNameEl = document.getElementById('location-name');
const locationDescEl = document.getElementById('location-description');
const locationImageEl = document.getElementById('location-image');
const clueListEl = document.getElementById('clue-list');
const travelOptionsEl = document.getElementById('travel-options');
const gameMessageEl = document.getElementById('game-message');
const caseTitleEl = document.getElementById('case-title');
const timeLeftEl = document.getElementById('time-left');
const investigateButtonsEl = document.getElementById('investigate-options');

// NEW: Badge display references
const badgeNameEl = document.getElementById('badge-name');
const gameBadgeNameEl = document.getElementById('game-badge-name');

// --- Game Initialization ---

// Start the game when the window loads
document.addEventListener('DOMContentLoaded', initGame);

/**
 * Fetches the game data from the JSON file and shows the case selection.
 */
async function initGame() {
    try {
        const response = await fetch('locations.json');
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        gameData = await response.json();
        showCaseSelection();
        populateCaseList();
        updateBadgeDisplay(); // Show badge on load
    } catch (error){
        console.error("Could not load game data:", error);
        alert("Error loading game data. Please try refreshing.");
    }
}

// --- Badge Logic ---

/**
 * REFACTORED: Returns the rank name for a given number of completed cases.
 * @param {number} casesCompleted - The number of cases solved.
 * @returns {string} The name of the rank.
 */
function getRankName(casesCompleted) {
    // UPDATED RANKS
    if (casesCompleted >= 10) return "Dharma-Anveshak"; // Seeker of Righteousness
    if (casesCompleted >= 6) return "Rakshak"; // Guardian
    if (casesCompleted >= 3) return "Sadhak"; // Detective
    if (casesCompleted >= 1) return "Jignasu"; // Seeker
    return "Pathik"; // Traveler
}

/**
 * Checks localStorage and updates all badge displays.
 */
function updateBadgeDisplay() {
    const casesCompleted = parseInt(localStorage.getItem('casesCompleted')) || 0;
    const rank = getRankName(casesCompleted); // Use the new helper function

    if (badgeNameEl) badgeNameEl.textContent = rank;
    if (gameBadgeNameEl) gameBadgeNameEl.textContent = rank;
}

// --- End of Badge Logic ---

/**
 * Hides all screens and shows the case selection screen.
 */
function showCaseSelection() {
    gameContainer.classList.add('hidden');
    caseBriefingContainer.classList.add('hidden');
    caseSelectionContainer.classList.remove('hidden');
    updateBadgeDisplay(); // Ensure badge is updated when returning to menu
}

/**
 * Fills the case selection list with buttons from gameData.
 */
function populateCaseList() {
    caseListEl.innerHTML = '';
    gameData.cases.forEach(caseInfo => {
        const button = document.createElement('button');
        button.textContent = caseInfo.title;
        button.onclick = () => showCaseBriefing(caseInfo.case_id);
        caseListEl.appendChild(button);
    });
}

/**
 * Hides other screens and shows the briefing for the selected case.
 * @param {string} caseId - The ID of the case to show.
 */
function showCaseBriefing(caseId) {
    const caseInfo = gameData.cases.find(c => c.case_id === caseId);
    if (!caseInfo) return;

    // Populate the briefing screen
    document.getElementById('briefing-title').textContent = caseInfo.title;
    document.getElementById('briefing-item').textContent = caseInfo.item;
    document.getElementById('briefing-thief').textContent = caseInfo.thief;
    document.getElementById('briefing-description').textContent = caseInfo.description;

    // Set the "Start Case" button's action
    document.getElementById('start-case-btn').onclick = () => loadCase(caseId);

    // Show the briefing screen
    caseSelectionContainer.classList.add('hidden');
    gameContainer.classList.add('hidden');
    caseBriefingContainer.classList.remove('hidden');
}

/**
 * Loads a new case, hides the briefing, and starts the game.
 * @param {string} caseId - The ID of the case to load.
 */
function loadCase(caseId) {
    gameState.currentCase = gameData.cases.find(c => c.case_id === caseId);
    if (!gameState.currentCase) {
        console.error(`Case ${caseId} not found!`);
        return;
    }

    gameState.currentStep = 0;
    gameState.timeLimit = 10;
    gameState.currentLocationId = gameState.currentCase.start_location;

    // Show game container and hide other screens
    gameContainer.classList.remove('hidden');
    caseSelectionContainer.classList.add('hidden');
    caseBriefingContainer.classList.add('hidden');

    // Reset UI
    gameMessageEl.textContent = '';
    gameMessageEl.className = ''; // Clear message colors
    travelOptionsEl.classList.remove('hidden');

    renderLocation();
    renderTravelOptions();
    updateUI();
    updateBadgeDisplay(); // Make sure badge is visible in-game
}

// --- Rendering Functions ---

/**
 * Displays the current location's details on the screen.
 */
function renderLocation() {
    const location = gameData.locations.find(loc => loc.id === gameState.currentLocationId);
    if (!location) return;

    locationNameEl.textContent = location.name;
    locationDescEl.textContent = location.description;
    
    // Check for image property, default to haridwar.jpg if missing
    const imageName = location.image || 'haridwar.jpg'; // Use image from JSON or a default
    locationImageEl.innerHTML = `<img src="images/${imageName}" alt="${location.name}">`;

    // Clear old clues
    clueListEl.innerHTML = '';
    
    // Show/Hide investigate buttons based on if it's the final location
    if (gameState.currentStep === gameState.currentCase.clue_path.length - 1) {
        investigateButtonsEl.classList.add('hidden');
    } else {
        investigateButtonsEl.classList.remove('hidden');
    }
}

/**
 * Creates and displays the travel buttons for the player.
 */
function renderTravelOptions() {
    travelOptionsEl.innerHTML = '<h3>Travel To:</h3>'; // Clear old buttons
    
    // Get the list of possible destinations for this case
    const options = gameState.currentCase.travel_options;
    
    options.forEach(locationId => {
        // Don't show a button for the current location
        if (locationId === gameState.currentLocationId) return;

        const location = gameData.locations.find(loc => loc.id === locationId);
        if (location) {
            const button = document.createElement('button');
            button.textContent = location.name;
            button.onclick = () => handleTravel(location.id);
            travelOptionsEl.appendChild(button);
        }
    });
}

/**
 * Updates static UI elements like time left and case title.
 */
function updateUI() {
    caseTitleEl.textContent = gameState.currentCase.title;
    timeLeftEl.textContent = `Time Remaining: ${gameState.timeLimit} Days`;
}

// --- Event Handlers ---

/**
 * Called when an "Investigate" button is clicked.
 * @param {string} source - The source of the clue (e.g., "Pujari", "Market", "Sadhu").
 */
function handleInvestigate(source) {
    const location = gameData.locations.find(loc => loc.id === gameState.currentLocationId);
    if (!location) return;

    // Find the correct clue for the current case path
    const nextStopId = gameState.currentCase.clue_path[gameState.currentStep + 1];
    const clue = location.clues.find(c => c.source === source && c.leads_to === nextStopId);

    if (clue) {
        // Add clue to the list, preventing duplicates
        if (!Array.from(clueListEl.children).some(li => li.textContent === clue.text)) {
            const li = document.createElement('li');
            li.textContent = clue.text;
            clueListEl.appendChild(li);
        }
        gameMessageEl.textContent = 'Clue found!';
        gameMessageEl.className = 'msg-win'; // Green message
    } else {
        // Check if ANY clue from this source exists
        const anyClue = location.clues.find(c => c.source === source);
        if (anyClue) {
            gameMessageEl.textContent = `The ${source} talks about other things, but nothing about your case.`;
        } else {
            gameMessageEl.textContent = `The ${source} has nothing to say.`;
        }
        gameMessageEl.className = 'msg-lose'; // Red message
    }
}

/**
 * Called when a "Travel" button is clicked.
 * @param {string} locationId - The ID of the location to travel to.
 */
function handleTravel(locationId) {
    // Check for game over
    if (gameState.timeLimit <= 0) {
        endGame(false);
        return;
    }

    // Spend time
    gameState.timeLimit--;
    updateUI();

    const correctNextId = gameState.currentCase.clue_path[gameState.currentStep + 1];

    if (locationId === correctNextId) {
        // Correct guess
        gameState.currentStep++;
        gameState.currentLocationId = locationId;
        gameMessageEl.textContent = `You follow Vakran's trail to ${locationId}!`;
        gameMessageEl.className = 'msg-win'; // Green message
        
        // Check for win
        if (gameState.currentStep === gameState.currentCase.clue_path.length - 1) {
            endGame(true);
        } else {
            renderLocation();
        }

    } else {
        // Wrong guess
        if (gameState.timeLimit <= 0) {
            endGame(false);
        } else {
            gameMessageEl.textContent = `You travel to ${locationId}, but Vakran is not here! You waste a day.`;
            gameMessageEl.className = 'msg-lose'; // Red message
        }
    }
}

/**
 * Ends the game, showing a win or lose message.
 * @param {boolean} isWin - True if the player won, false if they lost.
 */
function endGame(isWin) {
    investigateButtonsEl.classList.add('hidden');
    travelOptionsEl.classList.add('hidden');
    clueListEl.innerHTML = '';

    if (isWin) {
        renderLocation(); // Show the final location
        // Set default win message
        let winMessage = `You've cornered Vakran in ${gameState.currentLocationId}! You recover the ${gameState.currentCase.item}. Case Closed!`;

        // --- PROMOTION LOGIC ---
        const currentCaseId = gameState.currentCase.case_id;
        const solvedCases = JSON.parse(localStorage.getItem('solvedCases')) || [];
        
        if (!solvedCases.includes(currentCaseId)) {
            // Get old rank BEFORE saving new data
            const oldRank = getRankName(solvedCases.length);

            // Save new solved case
            solvedCases.push(currentCaseId);
            localStorage.setItem('solvedCases', JSON.stringify(solvedCases));
            
            // Update total count and get new rank
            const newCasesCompleted = solvedCases.length;
            localStorage.setItem('casesCompleted', newCasesCompleted);
            const newRank = getRankName(newCasesCompleted);

            // Check for promotion and add message
            if (newRank !== oldRank) {
                winMessage += `<br><strong class="promotion-message">Congratulations! You've been promoted to ${newRank}!</strong>`;
            }
            
            updateBadgeDisplay(); // Update the badge
        }
        // --- END PROMOTION LOGIC ---

        gameMessageEl.innerHTML = winMessage; // Use innerHTML to allow the <br> and <strong>
        gameMessageEl.className = 'msg-win'; // Green message
    } else {
        gameMessageEl.textContent = `You ran out of time! Vakran has escaped with the ${gameState.currentCase.item}. Case Failed.`;
        gameMessageEl.className = 'msg-lose'; // Red message
    }
}
// --- "How to Play" Modal Functions ---

// Get a reference to the modal
const instructionsModal = document.getElementById('how-to-play-modal');

/**
 * Shows the "How to Play" modal.
 */
function showInstructions() {
    if (instructionsModal) {
        instructionsModal.classList.remove('hidden');
    }
}

/**
 * Hides the "How to Play" modal.
 */
function hideInstructions() {
    if (instructionsModal) {
        instructionsModal.classList.add('hidden');
    }
}