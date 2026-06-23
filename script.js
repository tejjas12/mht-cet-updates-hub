// ===== MHT-CET 2026 Official Updates Hub =====

console.log("MHT-CET Updates Hub is loading...");

// ===== CONFIG =====
const CORS_PROXY = 'https://corsproxy.io/?';
const TARGET_URL = 'https://cetcell.mahacet.org/';
const REFRESH_TIME_SECONDS = 300; // 5 minutes

// ===== VARIABLES =====
let siteName = "MHT-CET Official Updates Hub";
let currentYear = 2026;
let refreshInterval = null;
let secondsUntilRefresh = REFRESH_TIME_SECONDS;
let globalNoticesCache = []; // Saved globally for Event Delegation optimization

// ===== DOM REFERENCES =====
const refreshButton = document.querySelector('#refresh-button');
const statusMessage = document.querySelector('#status-message');
const updateCountEl = document.querySelector('#updateCount');
const noticesList = document.querySelector('#notices-list');
const searchInput = document.getElementById('searchInput');
const topBtn = document.getElementById('topBtn');

// Detect notice category from description
function detectCategory(description) {
    let desc = description.toLowerCase();
    if (desc.includes('objection')) return 'Objection Redressal';
    if (desc.includes('result')) return 'Result';
    if (desc.includes('score card')) return 'Score Card';
    if (desc.includes('notice')) return 'Official Notice';
    return 'Announcement';
}

// ===== FUNCTIONS =====

// Show Loading State (Spinner and Skeleton combined)
function showLoadingState() {
    if (!noticesList) return;
    noticesList.innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
            <span>Fetching MHT-CET updates...</span>
        </div>
        <div class="news-card loading-card">
            <div>
                <div class="news-title">Connecting to cetcell.mahacet.org</div>
                <div class="news-meta">
                    <span class="date-chip">📅 Please wait</span>
                    <span class="group-tag">Fetching...</span>
                </div>
            </div>
        </div>
    `;
}

// Fetch data from official website
function fetchOfficialUpdates() {
    let verifyStatus = document.querySelector('#verificationStatus');
    
    if (statusMessage) statusMessage.textContent = "✅ Fetching from cetcell.mahacet.org...";
    if (verifyStatus) verifyStatus.innerHTML = "✅ Connecting to cetcell.mahacet.org...";

    fetch(CORS_PROXY + encodeURIComponent(TARGET_URL))
        .then(response => {
            if (!response.ok) throw new Error('HTTP ' + response.status);
            return response.text();
        })
        .then(htmlContent => {
            let newsItems = extractMHCETNews(htmlContent);

            if (newsItems.length === 0) {
                newsItems = getFallbackData();
            }

            displayNotices(newsItems);
            
            if (statusMessage) statusMessage.textContent = "✅ Updated at " + new Date().toLocaleTimeString();
            if (verifyStatus) {
                verifyStatus.innerHTML = `✅ Live: Data from cetcell.mahacet.org • ${newsItems.length} notices`;
            }
        })
        .catch(error => {
            console.error("❌ Network/CORS error:", error.message);
            if (statusMessage) statusMessage.textContent = `⚠️ Using cached data - retry in ${secondsUntilRefresh}s`;
            if (verifyStatus) verifyStatus.innerHTML = "⚠️ Fallback mode: Using cached data.";

            // Show fallback data only if container is empty
            if (noticesList && noticesList.children.length === 0) {
                displayNotices(getFallbackData());
            }
        });
}

// Update countdown display
function updateCountdownDisplay() {
    let minutes = Math.floor(secondsUntilRefresh / 60);
    let seconds = secondsUntilRefresh % 60;
    let countdownEl = document.querySelector('#countdown');
    if (countdownEl) {
        countdownEl.textContent = minutes + ":" + (seconds < 10 ? '0' : '') + seconds;
    }
}

// Auto-Refresh System (using a single synchronized interval)
function startAutoRefresh() {
    showLoadingState();
    fetchOfficialUpdates();

    if (refreshInterval) clearInterval(refreshInterval);
    
    refreshInterval = setInterval(function() {
        if (secondsUntilRefresh > 0) {
            secondsUntilRefresh--;
            updateCountdownDisplay();
        } else {
            fetchOfficialUpdates();
            secondsUntilRefresh = REFRESH_TIME_SECONDS;
            updateCountdownDisplay();
        }
    }, 1000);
}

// Fallback Data when fetch fails
function getFallbackData() {
    return [
        {
            examGroup: "PCB Group",
            title: "MAH-MHT-CET 2026 PCB Group - Official Updates",
            description: "Check official portal for latest announcements",
            date: new Date().toLocaleDateString('en-IN'),
            category: "Notice",
            link: "https://cetcell.mahacet.org/"
        },
        {
            examGroup: "PCM Group",
            title: "MAH-MHT-CET 2026 PCM Group - Latest Notifications",
            description: "Visit cetcell.mahacet.org for complete details",
            date: new Date().toLocaleDateString('en-IN'),
            category: "Notice",
            link: "https://cetcell.mahacet.org/"
        }
    ];
}

// Color coding by category
function getCategoryColor(category) {
    if (category.includes('Result')) return '#e8f5e9';
    if (category.includes('Objection')) return '#fff3e0';
    if (category.includes('Notice')) return '#e3f2fd';
    return '#f5f5f5';
}

// Render notices to the UI container
function displayNotices(notices) {
    if (!noticesList) {
        console.error("❌ Container #notices-list not found!");
        return;
    }

    noticesList.innerHTML = "";
    globalNoticesCache = notices; // Data saved to cache for Event Delegation

    if (!notices || notices.length === 0) {
        noticesList.innerHTML = '<p style="padding:1rem;">No MHT-CET announcements found.</p>';
        if (updateCountEl) updateCountEl.textContent = "0";
        return;
    }

    if (updateCountEl) updateCountEl.textContent = notices.length;

    notices.forEach(function(notice, index) {
        let card = document.createElement('div');
        card.className = "news-card";
        card.style.backgroundColor = getCategoryColor(notice.category);

        card.innerHTML = `
            <div>
                <div class="news-title">${notice.title}</div>
                <div class="news-meta">
                    <span class="date-chip">📅 ${notice.date}</span>
                    <span class="group-tag">${notice.examGroup || 'MHT-CET'}</span>
                    <span class="verify-badge">✅ ${notice.category}</span>
                </div>
            </div>
            <button class="view-btn" data-index="${index}">View Details →</button>
            <div class="details-panel" id="details-${index}" style="display:none;"></div>
        `;
        noticesList.appendChild(card);
    });
}

// ===== EVENT DELEGATION (Performance Optimization) =====
// Single event listener attached to parent container instead of individual cards
if (noticesList) {
    noticesList.addEventListener('click', function(e) {
        if (e.target && e.target.classList.contains('view-btn')) {
            let index = e.target.getAttribute('data-index');
            let notice = globalNoticesCache[index];
            let detailsPanel = document.getElementById(`details-${index}`);

            if (detailsPanel.style.display === "block") {
                detailsPanel.style.display = "none";
            } else {
                detailsPanel.style.display = "block";
                detailsPanel.innerHTML = `
                    <h3>${notice.title}</h3>
                    <p><strong>Date:</strong> ${notice.date}</p>
                    <p><strong>Category:</strong> ${notice.category}</p>
                    <p><strong>Group:</strong> ${notice.examGroup}</p>
                    <p>${notice.description || 'No description available.'}</p>
                    <a href="${notice.link}" target="_blank" class="official-btn">📄 Open Official Notice</a>
                `;
            }
        }
    });
}

// Extract MHT-CET notices from DOM parsed HTML
function extractMHCETNews(htmlContent) {
    let parser = new DOMParser();
    let doc = parser.parseFromString(htmlContent, 'text/html');
    let newsItems = [];
    let tables = doc.querySelectorAll('table');

    tables.forEach(table => {
        let rows = table.querySelectorAll('tr');
        rows.forEach(row => {
            let cells = row.querySelectorAll('td');
            if (cells.length >= 4) {
                let title = cells[1].textContent.trim();
                let category = cells[2].textContent.trim();
                let type = cells[3].textContent.trim();

                let fullText = (title + " " + category + " " + type).toLowerCase();
                if (fullText.includes('mht-cet') || fullText.includes('mht cet')) {
                    newsItems.push({
                        examGroup: title.includes('PCM') ? 'PCM Group' : title.includes('PCB') ? 'PCB Group' : 'MHT-CET',
                        title: title,
                        description: title,
                        date: type,
                        category: category,
                        link: "https://cetcell.mahacet.org/"
                    });
                }
            }
        });
    });

    console.log("Extracted " + newsItems.length + " MHT-CET items");
    return newsItems;
}

// ===== UTILITIES / HELPERS =====

function logViewport() {
    console.log("Viewport Width:", window.innerWidth, "Height:", window.innerHeight);
}
window.addEventListener('resize', logViewport);

// Search Bar Filtering
if (searchInput) {
    searchInput.addEventListener('keyup', function() {
        let searchText = this.value.toLowerCase();
        let cards = document.querySelectorAll('.news-card');

        cards.forEach(card => {
            let cardText = card.textContent.toLowerCase();
            card.style.display = cardText.includes(searchText) ? 'flex' : 'none';
        });
    });
}

// Back to Top Button
if (topBtn) {
    topBtn.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
}

// Refresh Button
if (refreshButton) {
    refreshButton.addEventListener('click', function() {
        secondsUntilRefresh = REFRESH_TIME_SECONDS;
        showLoadingState();
        fetchOfficialUpdates();
        updateCountdownDisplay();
    });
}

// ===== TEST HELPERS =====
function runTest(testName, testFunction) {
    try {
        testFunction();
        console.log("✅ Test PASSED:", testName);
    } catch (error) {
        console.error("❌ Test FAILED:", testName, "->", error.message);
    }
}

function testDisplayNotices() {
    let testData = [{ title: "Test Notice", date: "22/06/2026", category: "Test", examGroup: "PCM Group" }];
    displayNotices(testData);
    let container = document.querySelector('#notices-list');
    if (!container || !container.innerHTML.includes("Test Notice")) {
        throw new Error("Display function didn't render correctly");
    }
}

// ===== INITIALIZE =====
document.addEventListener('DOMContentLoaded', function() {
    startAutoRefresh();
    logViewport();

    // Tests executed safely inside initialization block to ensure elements exist
    runTest("Display Notices Function", testDisplayNotices);
});