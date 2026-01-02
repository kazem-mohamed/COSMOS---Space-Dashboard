// ====================================
// COSMOS - Space Dashboard JavaScript
// ====================================

// API Configuration
const NASA_API_KEY = 'w8FfbDMaGGIxCZBaZPVN3whutUfpEe40DcLPMBEW';
const NASA_APOD_URL = 'https://api.nasa.gov/planetary/apod';
const LAUNCHES_API_URL = 'https://lldev.thespacedevs.com/2.3.0/launches/upcoming/';
const PLANETS_API_URL = 'https://solar-system-opendata-proxy.vercel.app/api/planets';

// Global State
let planetsData = [];
let launchesData = [];

// ====================================
// Utility Functions
// ====================================

/**
 * Format date to YYYY-MM-DD
 */
function formatDate(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Format date for display (e.g., "March 14, 2024")
 */
function formatDisplayDate(dateString) {
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', options);
}

/**
 * Calculate days until a future date
 */
function daysUntil(dateString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDate = new Date(dateString);
  targetDate.setHours(0, 0, 0, 0);
  const diffTime = targetDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

/**
 * Show loading state
 */
function showLoading(elementId) {
  const element = document.getElementById(elementId);
  if (element) {
    element.classList.remove('hidden');
  }
}

/**
 * Hide loading state
 */
function hideLoading(elementId) {
  const element = document.getElementById(elementId);
  if (element) {
    element.classList.add('hidden');
  }
}

// ====================================
// NASA APOD Functions
// ====================================

/**
 * Fetch APOD data from NASA API
 */
async function fetchAPOD(date = null) {
  try {
    showLoading('apod-loading');
    
    let url = `${NASA_APOD_URL}?api_key=${NASA_API_KEY}`;
    if (date) {
      url += `&date=${date}`;
    }
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    displayAPOD(data);
    
    hideLoading('apod-loading');
  } catch (error) {
    console.error('Error fetching APOD:', error);
    hideLoading('apod-loading');
    alert('Failed to load Astronomy Picture of the Day. Please try again.');
  }
}

/**
 * Display APOD data in the UI
 */
function displayAPOD(data) {
  // Update title
  document.getElementById('apod-title').textContent = data.title;
  
  // Update dates
  const formattedDate = formatDisplayDate(data.date);
  document.getElementById('apod-date').textContent = `Astronomy Picture of the Day - ${formattedDate}`;
  document.getElementById('apod-date-detail').innerHTML = `<i class="far fa-calendar mr-2"></i>${data.date}`;
  document.getElementById('apod-date-info').textContent = data.date;
  
  // Update explanation
  document.getElementById('apod-explanation').textContent = data.explanation;
  
  // Update copyright
  const copyrightElement = document.getElementById('apod-copyright');
  if (data.copyright) {
    copyrightElement.textContent = `© ${data.copyright}`;
    copyrightElement.classList.remove('hidden');
  } else {
    copyrightElement.classList.add('hidden');
  }
  
  // Update media type
  document.getElementById('apod-media-type').textContent = data.media_type === 'video' ? 'Video' : 'Image';
  
  // Update image/video
  const container = document.getElementById('apod-image-container');
  container.innerHTML = '';
  
  if (data.media_type === 'video') {
    // Create iframe for video
    const iframe = document.createElement('iframe');
    iframe.src = data.url;
    iframe.className = 'w-full h-full';
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('allowfullscreen', 'true');
    container.appendChild(iframe);
  } else {
    // Create image element
    const img = document.createElement('img');
    img.src = data.url;
    img.alt = data.title;
    img.className = 'w-full h-full object-cover';
    
    // Add hover overlay for full resolution link
    const overlay = document.createElement('div');
    overlay.className = 'absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity';
    overlay.innerHTML = `
      <div class="absolute bottom-6 left-6 right-6">
        <a href="${data.hdurl || data.url}" target="_blank" class="block w-full py-3 bg-white/10 backdrop-blur-md rounded-lg font-semibold hover:bg-white/20 transition-colors text-center">
          <i class="fas fa-expand mr-2"></i>View Full Resolution
        </a>
      </div>
    `;
    
    container.appendChild(img);
    container.appendChild(overlay);
  }
}

/**
 * Initialize APOD section
 */
function initAPOD() {
  // Set today's date as default
  const today = formatDate(new Date());
  const dateInput = document.getElementById('apod-date-input');
  dateInput.value = today;
  dateInput.max = today;
  
  // Load today's APOD
  fetchAPOD();
  
  // Date input change handler
  dateInput.addEventListener('change', (e) => {
    const selectedDate = e.target.value;
    document.querySelector('.date-input-wrapper span').textContent = formatDisplayDate(selectedDate);
  });
  
  // Load date button
  document.getElementById('load-date-btn').addEventListener('click', () => {
    const selectedDate = dateInput.value;
    if (selectedDate) {
      fetchAPOD(selectedDate);
    }
  });
  
  // Today button
  document.getElementById('today-apod-btn').addEventListener('click', () => {
    dateInput.value = today;
    document.querySelector('.date-input-wrapper span').textContent = formatDisplayDate(today);
    fetchAPOD();
  });
}

// ====================================
// Launches Functions
// ====================================

/**
 * Fetch upcoming launches from SpaceDevs API
 */
async function fetchLaunches() {
  try {
    const response = await fetch(`${LAUNCHES_API_URL}?limit=10`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    launchesData = data.results;
    displayLaunches(launchesData);
    updateLaunchesCount(launchesData.length);
  } catch (error) {
    console.error('Error fetching launches:', error);
    alert('Failed to load launch data. Please try again.');
  }
}

/**
 * Handle image loading error
 */
function handleImageError(imgElement) {
  // Hide the image
  imgElement.style.display = 'none';
  
  // Show fallback icon
  const parent = imgElement.parentElement;
  const fallback = document.createElement('div');
  fallback.className = 'absolute inset-0 flex items-center justify-center bg-slate-900/50';
  fallback.innerHTML = '<i class="fas fa-rocket text-5xl text-slate-700"></i>';
  parent.insertBefore(fallback, parent.firstChild);
}

/**
 * Display launches in the UI
 */
function displayLaunches(launches) {
  const grid = document.getElementById('launches-grid');
  grid.innerHTML = '';
  
  launches.forEach((launch, index) => {
    const card = createLaunchCard(launch, index === 0);
    grid.appendChild(card);
  });
  
  // Update featured launch
  if (launches.length > 0) {
    updateFeaturedLaunch(launches[0]);
  }
}

/**
 * Create a launch card element
 */
function createLaunchCard(launch, isFeatured = false) {
  const card = document.createElement('div');
  card.className = 'bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer';
  
  // Get status badge color
  const statusColor = getStatusColor(launch.status.abbrev);
  
  // Format date and time
  const launchDate = new Date(launch.net);
  const formattedDate = launchDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formattedTime = launchDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';
  
  // IMPORTANT: API returns image object with image_url property, not just a string!
  const imageUrl = launch.image?.image_url || null;
  const hasValidImage = imageUrl && imageUrl.trim() !== '';
  // Fallback rocket image
  const fallbackImage = 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?w=400&h=300&fit=crop';
  
  card.innerHTML = `
    <div class="relative h-48 bg-slate-900/50 flex items-center justify-center overflow-hidden">
      <img 
        src="${hasValidImage ? imageUrl : fallbackImage}" 
        alt="${launch.name}" 
        class="w-full h-full object-cover launch-image"
        loading="lazy"
        onerror="if(this.src !== '${fallbackImage}') this.src='${fallbackImage}';"
      >
      <div class="absolute top-3 right-3">
        <span class="px-3 py-1 ${statusColor} backdrop-blur-sm rounded-full text-xs font-semibold">
          ${launch.status.abbrev}
        </span>
      </div>
    </div>
    <div class="p-5">
      <div class="mb-3">
        <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">
          ${launch.name}
        </h4>
        <p class="text-sm text-slate-400 flex items-center gap-2">
          <i class="fas fa-building text-xs"></i>
          ${launch.launch_service_provider.name}
        </p>
      </div>
      <div class="space-y-2 mb-4">
        <div class="flex items-center gap-2 text-sm">
          <i class="fas fa-calendar text-slate-500 w-4"></i>
          <span class="text-slate-300">${formattedDate}</span>
        </div>
        <div class="flex items-center gap-2 text-sm">
          <i class="fas fa-clock text-slate-500 w-4"></i>
          <span class="text-slate-300">${formattedTime}</span>
        </div>
        <div class="flex items-center gap-2 text-sm">
          <i class="fas fa-rocket text-slate-500 w-4"></i>
          <span class="text-slate-300">${launch.rocket.configuration.name}</span>
        </div>
        <div class="flex items-center gap-2 text-sm">
          <i class="fas fa-map-marker-alt text-slate-500 w-4"></i>
          <span class="text-slate-300 line-clamp-1">${launch.pad.name}</span>
        </div>
      </div>
      <div class="flex items-center gap-2 pt-4 border-t border-slate-700">
        <button class="flex-1 px-4 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-sm font-semibold">
          Details
        </button>
        <button class="px-3 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors">
          <i class="far fa-heart"></i>
        </button>
      </div>
    </div>
  `;
  
  return card;
}

/**
 * Update featured launch section
 */
function updateFeaturedLaunch(launch) {
  const featuredSection = document.getElementById('featured-launch');
  if (!featuredSection) return;
  
  const statusColor = getStatusColor(launch.status.abbrev);
  const launchDate = new Date(launch.net);
  const formattedDate = launchDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const formattedTime = launchDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';
  const daysLeft = daysUntil(launch.net);
  
  // IMPORTANT: API returns image object with image_url property
  const imageUrl = launch.image?.image_url || null;
  const hasValidImage = imageUrl && imageUrl.trim() !== '';
  // Fallback rocket image
  const fallbackImage = 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?w=800&h=600&fit=crop';
  
  featuredSection.innerHTML = `
    <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
      <div class="absolute inset-0 bg-linear-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
        <div class="flex flex-col justify-between">
          <div>
            <div class="flex items-center gap-3 mb-4">
              <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold flex items-center gap-2">
                <i class="fas fa-star"></i>
                Featured Launch
              </span>
              <span class="px-4 py-1.5 ${statusColor} rounded-full text-sm font-semibold">
                ${launch.status.abbrev}
              </span>
            </div>
            <h3 class="text-3xl font-bold mb-3 leading-tight">
              ${launch.name}
            </h3>
            <div class="flex flex-col xl:flex-row xl:items-center gap-4 mb-6 text-slate-400">
              <div class="flex items-center gap-2">
                <i class="fas fa-building"></i>
                <span>${launch.launch_service_provider.name}</span>
              </div>
              <div class="flex items-center gap-2">
                <i class="fas fa-rocket"></i>
                <span>${launch.rocket.configuration.name}</span>
              </div>
            </div>
            <div class="inline-flex items-center gap-3 px-6 py-3 bg-linear-to-r from-blue-500/20 to-purple-500/20 rounded-xl mb-6">
              <i class="fas fa-clock text-2xl text-blue-400"></i>
              <div>
                <p class="text-2xl font-bold text-blue-400">${daysLeft > 0 ? daysLeft : 'Today'}</p>
                <p class="text-xs text-slate-400">${daysLeft > 0 ? 'Days Until Launch' : 'Launching Today'}</p>
              </div>
            </div>
            <div class="grid xl:grid-cols-2 gap-4 mb-6">
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                  <i class="fas fa-calendar"></i>
                  Launch Date
                </p>
                <p class="font-semibold">${formattedDate}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                  <i class="fas fa-clock"></i>
                  Launch Time
                </p>
                <p class="font-semibold">${formattedTime}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                  <i class="fas fa-map-marker-alt"></i>
                  Location
                </p>
                <p class="font-semibold text-sm">${launch.pad.location.name}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2">
                  <i class="fas fa-globe"></i>
                  Country
                </p>
                <p class="font-semibold">${launch.pad.location.country_code}</p>
              </div>
            </div>
            <p class="text-slate-300 leading-relaxed mb-6">
              ${launch.mission ? launch.mission.description : 'No mission description available.'}
            </p>
          </div>
          <div class="flex flex-col md:flex-row gap-3">
            <button class="flex-1 self-start md:self-center px-6 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold flex items-center justify-center gap-2">
              <i class="fas fa-info-circle"></i>
              View Full Details
            </button>
            <div class="icons self-end md:self-center">
              <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors">
                <i class="far fa-heart"></i>
              </button>
              <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors">
                <i class="fas fa-bell"></i>
              </button>
            </div>
          </div>
        </div>
        <div class="relative">
          <div class="relative h-full min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50">
            <img 
              src="${hasValidImage ? imageUrl : fallbackImage}" 
              alt="${launch.name}" 
              class="w-full h-full object-cover"
              loading="lazy"
              onerror="if(this.src !== '${fallbackImage}') this.src='${fallbackImage}';"
            >
            <div class="absolute inset-0 bg-linear-to-t from-slate-900 via-transparent to-transparent"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Get status badge color based on status abbreviation
 */
function getStatusColor(status) {
  const colors = {
    'Go': 'bg-green-500/90 text-white',
    'TBC': 'bg-yellow-500/90 text-white',
    'TBD': 'bg-blue-500/90 text-white',
    'Success': 'bg-green-500/90 text-white',
    'Failure': 'bg-red-500/90 text-white',
    'Hold': 'bg-orange-500/90 text-white',
  };
  return colors[status] || 'bg-slate-500/90 text-white';
}

/**
 * Update launches count in header
 */
function updateLaunchesCount(count) {
  document.getElementById('launches-count').textContent = `${count} Launches`;
  document.getElementById('launches-count-mobile').textContent = count;
}

/**
 * Initialize Launches section
 */
function initLaunches() {
  fetchLaunches();
}

// ====================================
// Planets Functions
// ====================================

/**
 * Fetch planets data from Solar System OpenData API
 */
async function fetchPlanets() {
  try {
    const response = await fetch(PLANETS_API_URL);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    planetsData = data.bodies.filter(body => body.isPlanet);
    
    // Sort planets by distance from sun
    planetsData.sort((a, b) => a.semimajorAxis - b.semimajorAxis);
    
    // Display first planet (Earth by default)
    const earth = planetsData.find(p => p.englishName === 'Earth');
    if (earth) {
      displayPlanetDetails(earth);
    }
  } catch (error) {
    console.error('Error fetching planets:', error);
    alert('Failed to load planets data. Please try again.');
  }
}

/**
 * Display planet details in the UI
 */
function displayPlanetDetails(planet) {
  // Update planet name
  document.getElementById('planet-detail-name').textContent = planet.englishName;
  
  // Update planet image
  const planetImage = document.getElementById('planet-detail-image');
  planetImage.src = `./assets/images/${planet.englishName.toLowerCase()}.png`;
  planetImage.alt = planet.englishName;
  
  // Update description (using predefined descriptions)
  const descriptions = {
    'Mercury': 'Mercury is the smallest planet in our solar system and the closest to the Sun. It has a heavily cratered surface similar to our Moon, and experiences extreme temperature variations.',
    'Venus': 'Venus is the second planet from the Sun and is often called Earth\'s "sister planet" due to their similar size. However, Venus has a thick, toxic atmosphere that traps heat, making it the hottest planet.',
    'Earth': 'Earth is the third planet from the Sun and the only astronomical object known to harbor life. About 29% of Earth\'s surface is land consisting of continents and islands. The remaining 71% is covered with water.',
    'Mars': 'Mars is the fourth planet from the Sun and is often called the "Red Planet" due to its reddish appearance. It has the largest volcano in the solar system and evidence of ancient water flows.',
    'Jupiter': 'Jupiter is the largest planet in our solar system. It\'s a gas giant with a famous Great Red Spot, a massive storm that has been raging for hundreds of years. Jupiter has at least 79 known moons.',
    'Saturn': 'Saturn is best known for its spectacular ring system, made of billions of pieces of ice and rock. It\'s the second-largest planet and has at least 82 known moons.',
    'Uranus': 'Uranus is an ice giant that rotates on its side, likely due to a collision billions of years ago. It has a blue-green color due to methane in its atmosphere.',
    'Neptune': 'Neptune is the eighth and farthest planet from the Sun. It\'s an ice giant with the strongest winds in the solar system, reaching speeds of 1,200 mph.'
  };
  
  document.getElementById('planet-detail-description').textContent = descriptions[planet.englishName] || 'No description available.';
  
  // Update basic stats
  document.getElementById('planet-distance').textContent = `${(planet.semimajorAxis / 1000000).toFixed(1)}M km`;
  document.getElementById('planet-radius').textContent = `${planet.meanRadius.toLocaleString()} km`;
  document.getElementById('planet-mass').textContent = `${planet.mass.massValue.toExponential(2)} × 10²⁴ kg`;
  document.getElementById('planet-density').textContent = `${planet.density.toFixed(2)} g/cm³`;
  document.getElementById('planet-orbital-period').textContent = `${(planet.sideralOrbit / 365.25).toFixed(1)} years`;
  document.getElementById('planet-rotation').textContent = `${planet.sideralRotation.toFixed(1)} hours`;
  document.getElementById('planet-moons').textContent = planet.moons ? planet.moons.length : '0';
  document.getElementById('planet-gravity').textContent = `${planet.gravity.toFixed(1)} m/s²`;
  
  // Update discovery info
  document.getElementById('planet-discoverer').textContent = planet.discoveredBy || 'Known since antiquity';
  document.getElementById('planet-discovery-date').textContent = planet.discoveryDate || 'Ancient';
  document.getElementById('planet-body-type').textContent = planet.bodyType;
  document.getElementById('planet-volume').textContent = planet.vol ? `${planet.vol.volValue.toExponential(2)} × 10¹⁰ km³` : 'N/A';
  
  // Update orbital characteristics
  document.getElementById('planet-perihelion').textContent = planet.perihelion ? `${(planet.perihelion / 1000000).toFixed(1)}M km` : 'N/A';
  document.getElementById('planet-aphelion').textContent = planet.aphelion ? `${(planet.aphelion / 1000000).toFixed(1)}M km` : 'N/A';
  document.getElementById('planet-eccentricity').textContent = planet.eccentricity ? planet.eccentricity.toFixed(4) : 'N/A';
  document.getElementById('planet-inclination').textContent = planet.inclination ? `${planet.inclination.toFixed(2)}°` : 'N/A';
  document.getElementById('planet-axial-tilt').textContent = planet.axialTilt ? `${planet.axialTilt.toFixed(2)}°` : 'N/A';
  document.getElementById('planet-temp').textContent = planet.avgTemp ? `${planet.avgTemp}°C` : 'N/A';
  document.getElementById('planet-escape').textContent = planet.escape ? `${(planet.escape / 1000).toFixed(1)} km/s` : 'N/A';
  
  // Update quick facts
  const factsMap = {
    'Mercury': [
      'Smallest planet in the solar system',
      'One day lasts 176 Earth days',
      'No atmosphere or moons',
      'Surface temperature ranges from -173°C to 427°C'
    ],
    'Venus': [
      'Hottest planet in the solar system',
      'Rotates backwards (retrograde)',
      'Day longer than its year',
      'Thick atmosphere of carbon dioxide'
    ],
    'Earth': [
      'Only known planet with liquid water',
      'Atmosphere contains 78% nitrogen',
      'Magnetic field protects from solar wind',
      'Formed 4.54 billion years ago'
    ],
    'Mars': [
      'Home to the tallest volcano (Olympus Mons)',
      'Has two small moons: Phobos and Deimos',
      'Dust storms can engulf the entire planet',
      'Evidence of ancient river valleys'
    ],
    'Jupiter': [
      'Largest planet in the solar system',
      'Great Red Spot is a giant storm',
      'Has a faint ring system',
      'Magnetic field 20,000 times stronger than Earth\'s'
    ],
    'Saturn': [
      'Least dense planet (would float in water)',
      'Rings are made of ice and rock',
      'Has 82 known moons',
      'Wind speeds reach 1,800 km/h'
    ],
    'Uranus': [
      'Rotates on its side (98° tilt)',
      'Coldest planetary atmosphere (-224°C)',
      'Has 13 faint rings',
      'Discovered in 1781 by William Herschel'
    ],
    'Neptune': [
      'Strongest winds in the solar system',
      'Has a dark spot similar to Jupiter\'s',
      'Takes 165 Earth years to orbit the Sun',
      'Discovered through mathematical predictions'
    ]
  };
  
  const factsElement = document.getElementById('planet-facts');
  const facts = factsMap[planet.englishName] || [];
  factsElement.innerHTML = facts.map(fact => `
    <li class="flex items-start">
      <i class="fas fa-check text-green-400 mt-1 mr-2"></i>
      <span class="text-slate-300">${fact}</span>
    </li>
  `).join('');
}

/**
 * Initialize Planets section
 */
function initPlanets() {
  fetchPlanets();
  
  // Add click handlers to planet cards
  const planetCards = document.querySelectorAll('.planet-card');
  planetCards.forEach(card => {
    card.addEventListener('click', () => {
      const planetId = card.dataset.planetId;
      const planet = planetsData.find(p => p.englishName.toLowerCase() === planetId);
      if (planet) {
        displayPlanetDetails(planet);
        
        // Scroll to details
        document.querySelector('.xl\\:col-span-2').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// ====================================
// Navigation & UI Functions
// ====================================

/**
 * Initialize navigation between sections
 */
function initNavigation() {
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('.app-section');
  
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      
      // Get target section
      const targetSection = link.dataset.section;
      
      // Update active state
      navLinks.forEach(l => {
        l.classList.remove('bg-blue-500/10', 'text-blue-400');
        l.classList.add('text-slate-300', 'hover:bg-slate-800');
      });
      link.classList.add('bg-blue-500/10', 'text-blue-400');
      link.classList.remove('text-slate-300', 'hover:bg-slate-800');
      
      // Show target section
      sections.forEach(section => {
        if (section.dataset.section === targetSection) {
          section.classList.remove('hidden');
        } else {
          section.classList.add('hidden');
        }
      });
      
      // Close mobile sidebar
      const sidebar = document.getElementById('sidebar');
      sidebar.classList.remove('sidebar-open');
    });
  });
}

/**
 * Initialize sidebar toggle for mobile
 */
function initSidebar() {
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const sidebar = document.getElementById('sidebar');
  
  sidebarToggle.addEventListener('click', () => {
    sidebar.classList.toggle('sidebar-open');
  });
  
  // Close sidebar when clicking outside on mobile
  document.addEventListener('click', (e) => {
    if (window.innerWidth < 1024) {
      if (!sidebar.contains(e.target) && !sidebarToggle.contains(e.target)) {
        sidebar.classList.remove('sidebar-open');
      }
    }
  });
}

// ====================================
// Initialization
// ====================================

/**
 * Initialize the application
 */
document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 Initializing COSMOS Space Dashboard...');
  
  // Initialize all sections
  initNavigation();
  initSidebar();
  initAPOD();
  initLaunches();
  initPlanets();
  
  console.log('✨ COSMOS Space Dashboard Ready!');
});