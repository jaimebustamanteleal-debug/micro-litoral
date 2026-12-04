import { STOPS_IDA, STOPS_VUELTA } from './stops.js';
import { calculateEta, resetEtaSmoothing } from './eta.js';
import { playAlertBeep, triggerSystemNotification } from './notifications.js';
import {
  requestWakeLock,
  releaseWakeLock,
  calculateDistanceKm,
  evaluateGpsSignal,
  createBusPinSvg,
  fetchStreetRouteCoordinates,
  snapPointToPolyline
} from './gps.js';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.update().catch(() => {});
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            window.location.reload();
          }
        });
      });
    }).catch(() => {});
  });
}

const I18N = {
  es: {
    planTrip: 'Planificar Viaje',
    boardingStop: 'Parada de Subida',
    alightingStop: 'Parada de Bajada',
    estArrival: 'Llegada Estimada',
    stops: 'Paradas',
    stopsLower: 'paradas',
    nextDeparture: 'Próxima Salida',
    startTracking: '🚌 Iniciar Seguimiento',
    myTripsTitle: 'Últimos 10 Viajes',
    recentDestinations: 'Destinos Recientes',
    saveCurrentRoute: 'Guardar Trayecto Actual',
    savedRoutes: 'Mis Rutas Guardadas',
    profileAndPrefs: 'Perfil y Preferencias',
    yourName: 'Tu Nombre',
    speedUnit: 'Unidad',
    language: 'Idioma',
    visualTheme: 'Tema Visual',
    notificationsGps: 'Notificaciones y Push',
    pushDesc: 'Activa las notificaciones push y alertas de sistema para recibir avisos con vibración en segundo plano y Google Play.',
    activatePushBtn: '🔔 Activar Notificaciones Push',
    info: 'Información',
    howItWorksBtn: '💡 Cómo funciona',
    faqBtn: '❓ Preguntas',
    navHome: 'Inicio',
    navTrips: 'Mis viajes',
    navFavs: 'Favoritos',
    navSettings: 'Ajustes',
    recenter: 'Centrar micro',
    tripMins: 'Min Viaje',
    changeStop: 'Cambiar parada de bajada',
    cancelTracking: '❌ Cancelar Seguimiento',
    details: '📊 Detalles',
    hide: '🔽 Ocultar',
    finishTrip: '🏁 Terminar Viaje',
    repeatTrip: '🔄 Repetir viaje',
    clearBtn: 'Limpiar',
    saveBtn: '⭐ Guardar',
    useBtn: 'Usar',
    noTripsYet: 'Aún no has registrado viajes completados.',
    noFavsYet: 'Aún no tienes rutas favoritas guardadas.',
    early: '🟢 Adelantado',
    ontime: '🔵 A tiempo',
    delayed: '🟠 Con retraso',
    remainingWord: 'restantes',
    atStopText: 'En paradero',
    currentStopTag: '🛑 PARADA ACTUAL',
    approachingStopTag: '⚠️ LLEGANDO A PARADA',
    nextStopTag: '➡ PARADA SIGUIENTE',
    getOffHereTag: '📍 ¡BAJA AQUÍ! DESTINO ALCANZADO',
    prepNextTag: '🔔 ¡PREPÁRATE PARA BAJAR! (Siguiente parada)',
    prep2StopsTag: '🔔 ¡PREPÁRATE PARA BAJAR! (Faltan 2 paradas)',
    dirIda: 'Hacia San Antonio',
    dirVuelta: 'Hacia El Yeco'
  },
  pt: {
    planTrip: 'Planejar Viagem',
    boardingStop: 'Ponto de Embarque',
    alightingStop: 'Ponto de Desembarque',
    estArrival: 'Chegada Estimada',
    stops: 'Paradas',
    stopsLower: 'paradas',
    nextDeparture: 'Próxima Saída',
    startTracking: '🚌 Iniciar Rastreamento',
    myTripsTitle: 'Últimas 10 Viagens',
    recentDestinations: 'Destinos Recentes',
    saveCurrentRoute: 'Salvar Trajeto Atual',
    savedRoutes: 'Minhas Rotas Salvas',
    profileAndPrefs: 'Perfil e Preferências',
    yourName: 'Seu Nome',
    speedUnit: 'Unidade',
    language: 'Idioma',
    visualTheme: 'Tema Visual',
    notificationsGps: 'Notificações e Push',
    pushDesc: 'Ative as notificações push e alertas do sistema para receber avisos com vibração em segundo plano e no Google Play.',
    activatePushBtn: '🔔 Ativar Notificações Push',
    info: 'Informação',
    howItWorksBtn: '💡 Como funciona',
    faqBtn: '❓ Perguntas',
    navHome: 'Início',
    navTrips: 'Viagens',
    navFavs: 'Favoritos',
    navSettings: 'Ajustes',
    recenter: 'Centralizar ônibus',
    tripMins: 'Min Viagem',
    changeStop: 'Alterar ponto de desembarque',
    cancelTracking: '❌ Cancelar Rastreamento',
    details: '📊 Detalhes',
    hide: '🔽 Ocultar',
    finishTrip: '🏁 Encerrar Viagem',
    repeatTrip: '🔄 Repetir viagem',
    clearBtn: 'Limpar',
    saveBtn: '⭐ Salvar',
    useBtn: 'Usar',
    noTripsYet: 'Você ainda não registrou viagens concluídas.',
    noFavsYet: 'Você ainda não tem rotas favoritas salvas.',
    early: '🟢 Adiantado',
    ontime: '🔵 No horário',
    delayed: '🟠 Com atraso',
    remainingWord: 'restantes',
    atStopText: 'No ponto',
    currentStopTag: '🛑 PARADA ATUAL',
    approachingStopTag: '⚠️ CHEGANDO AO PONTO',
    nextStopTag: '➡ PRÓXIMA PARADA',
    getOffHereTag: '📍 DESÇA AQUI! DESTINO ALCANÇADO',
    prepNextTag: '🔔 PREPARE-SE PARA DESCER! (Próxima parada)',
    prep2StopsTag: '🔔 PREPARE-SE PARA DESCER! (Faltam 2 paradas)',
    dirIda: 'Para San Antonio',
    dirVuelta: 'Para El Yeco'
  },
  en: {
    planTrip: 'Plan Trip',
    boardingStop: 'Boarding Stop',
    alightingStop: 'Alighting Stop',
    estArrival: 'Estimated Arrival',
    stops: 'Stops',
    stopsLower: 'stops',
    nextDeparture: 'Next Departure',
    startTracking: '🚌 Start Tracking',
    myTripsTitle: 'Last 10 Trips',
    recentDestinations: 'Recent Destinations',
    saveCurrentRoute: 'Save Current Route',
    savedRoutes: 'Saved Routes',
    profileAndPrefs: 'Profile & Preferences',
    yourName: 'Your Name',
    speedUnit: 'Unit',
    language: 'Language',
    visualTheme: 'Visual Theme',
    notificationsGps: 'Notifications & Push',
    pushDesc: 'Enable push notifications and system alerts to receive background vibration alerts and Google Play updates.',
    activatePushBtn: '🔔 Enable Push Notifications',
    info: 'Information',
    howItWorksBtn: '💡 How it works',
    faqBtn: '❓ FAQ',
    navHome: 'Home',
    navTrips: 'My Trips',
    navFavs: 'Favorites',
    navSettings: 'Settings',
    recenter: 'Center bus',
    tripMins: 'Trip Mins',
    changeStop: 'Change destination stop',
    cancelTracking: '❌ Cancel Tracking',
    details: '📊 Details',
    hide: '🔽 Hide',
    finishTrip: '🏁 Finish Trip',
    repeatTrip: '🔄 Repeat trip',
    clearBtn: 'Clear',
    saveBtn: '⭐ Save',
    useBtn: 'Use',
    noTripsYet: 'No completed trips recorded yet.',
    noFavsYet: 'No saved favorite routes yet.',
    early: '🟢 Ahead of schedule',
    ontime: '🔵 On time',
    delayed: '🟠 Delayed',
    remainingWord: 'remaining',
    atStopText: 'At stop',
    currentStopTag: '🛑 CURRENT STOP',
    approachingStopTag: '⚠️ APPROACHING STOP',
    nextStopTag: '➡ NEXT STOP',
    getOffHereTag: '📍 GET OFF HERE! DESTINATION REACHED',
    prepNextTag: '🔔 GET READY TO ALIGHT! (Next stop)',
    prep2StopsTag: '🔔 GET READY TO ALIGHT! (2 stops away)',
    dirIda: 'To San Antonio',
    dirVuelta: 'To El Yeco'
  }
};

function safeJsonParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(fallback) && !Array.isArray(parsed) ? fallback : parsed;
  } catch (e) {
    localStorage.removeItem(key);
    return fallback;
  }
}

const VALID_IDA = Array.isArray(STOPS_IDA) && STOPS_IDA.length > 0 ? STOPS_IDA : [];
const VALID_VUELTA = Array.isArray(STOPS_VUELTA) && STOPS_VUELTA.length > 0 ? STOPS_VUELTA : VALID_IDA;

let ROUTE_STOPS = VALID_IDA;
let state = {
  userName: localStorage.getItem("userName") || "Pasajero",
  theme: localStorage.getItem("appTheme") || "auto",
  speedUnit: localStorage.getItem("speedUnit") || "kmh",
  lang: localStorage.getItem("appLang") || "es",
  direction: "IDA",
  startStopId: VALID_IDA[0] ? VALID_IDA[0].id : "",
  endStopId: VALID_IDA[VALID_IDA.length - 1] ? VALID_IDA[VALID_IDA.length - 1].id : "",
  originStopObj: null,
  isTripActive: false,
  currentBaseIndex: 0,
  atStop: false,
  isGpsLive: false,
  gpsAccuracy: null,
  autoFollowMap: true,
  userTouchedStartStop: false,
  tripStartTime: null,
  watchPositionId: null,
  currentSpeedKmh: 0,
  avgSpeedKmh: 0,
  totalSpeedReadings: 0,
  sumSpeedReadings: 0,
  lastLat: null,
  lastLng: null,
  snappedLat: null,
  snappedLng: null,
  alert2StopsTriggered: false,
  alert1StopTriggered: false,
  alertArrivedTriggered: false,
  favorites: safeJsonParse("favorites", []),
  recentDestinations: safeJsonParse("recentDestinations", []),
  tripHistory: safeJsonParse("tripHistory", [])
};

let fullMap = null;
let busMarker = null;
let routePolyline = null;
let staticStreetCoords = [];
let stopsLayerGroup = null;
let pedestrianMap = null;
let pedestrianPersonMarker = null;
let pedestrianStopMarker = null;

document.addEventListener("DOMContentLoaded", () => {
  try { checkAutoTheme(); } catch (e) {}
  try { initNavigation(); } catch (e) {}
  try { initUI(); } catch (e) {}
  try { applyLanguage(state.lang); } catch (e) {}
  try { checkPermissionsStatus(); } catch (e) {}
  try { checkUrlShortcuts(); } catch (e) {}
  try { renderFavorites(); } catch (e) {}
  try { renderRecentDestinations(); } catch (e) {}
  try { renderTripHistory(); } catch (e) {}
  restoreSessionSafely();

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && state.isTripActive) {
      requestWakeLock();
      syncGpsPositionToClosestStop();
      initGPS();
    }
  });
});

function t(key) {
  return (I18N[state.lang] && I18N[state.lang][key]) || I18N.es[key] || key;
}

function applyLanguage(lang) {
  state.lang = I18N[lang] ? lang : "es";
  localStorage.setItem("appLang", state.lang);
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    if (t(key)) el.innerText = t(key);
  });

  const dirSel = document.getElementById("selectDirection");
  if (dirSel && dirSel.options.length >= 2) {
    dirSel.options[0].text = t("dirIda");
    dirSel.options[1].text = t("dirVuelta");
  }

  updateHeaderGreeting(null);
  updateUnitLabels();
  updateBusMarkerSignalVisual();
  updateSetupSummary();
  renderFavorites();
  renderTripHistory();
}

function updateUnitLabels() {
  const isMph = state.speedUnit === "mph";
  const setupDistLbl = document.getElementById("setupDistUnitLabel");
  if (setupDistLbl) setupDistLbl.innerText = isMph ? "Mi Aprox" : "Km Aprox";

  const lblCurr = document.getElementById("lblCurrentSpeedUnit");
  const lblAvg = document.getElementById("lblAvgSpeedUnit");
  if (lblCurr) lblCurr.innerText = isMph ? "mph Act." : "km/h Act.";
  if (lblAvg) lblAvg.innerText = isMph ? "mph Prom." : "km/h Prom.";

  const elCurr = document.getElementById("gpsCurrentSpeed");
  const elAvg = document.getElementById("gpsAvgSpeed");
  if (elCurr) elCurr.innerText = formatSpeed(state.currentSpeedKmh);
  if (elAvg) elAvg.innerText = formatSpeed(state.avgSpeedKmh);
}

function formatSpeed(kmh) {
  if (state.speedUnit === "mph") return Math.round((kmh || 0) * 0.621371);
  return Math.round(kmh || 0);
}

function formatDistanceValue(km) {
  if (state.speedUnit === "mph") return ((km || 0) * 0.621371).toFixed(1);
  return (km || 0).toFixed(1);
}

function formatDurationHMS(ms) {
  const totalSec = Math.max(1, Math.floor((ms || 0) / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function initNavigation() {
  const navButtons = document.querySelectorAll(".nav-item");
  navButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.tab);
    });
  });
}

function switchTab(tabId) {
  const tabs = ["tabInicio", "tabMisViajes", "tabFavoritos", "tabConfig"];
  tabs.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("hidden", id !== tabId);
  });
  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
  });
  if (tabId === "tabMisViajes") renderTripHistory();
}

function checkAutoTheme() {
  const savedTheme = localStorage.getItem("appTheme");
  if (savedTheme && savedTheme !== "auto") {
    applyTheme(savedTheme);
  } else {
    const hour = new Date().getHours();
    applyTheme((hour >= 19 || hour < 7) ? "dark" : "light");
  }
}

function applyTheme(theme) {
  state.theme = theme;
  localStorage.setItem("appTheme", theme);
  const btn = document.getElementById("btnThemeToggle");
  if (theme === "dark") {
    document.body.classList.add("dark-mode");
    if (btn) btn.innerText = "☀️ Modo Claro";
  } else {
    document.body.classList.remove("dark-mode");
    if (btn) btn.innerText = "🌙 Modo Oscuro";
  }
}

function checkUrlShortcuts() {
  const urlParams = new URLSearchParams(window.location.search);
  const dirParam = urlParams.get('dir');
  if (dirParam && (dirParam === 'IDA' || dirParam === 'VUELTA')) {
    state.direction = dirParam;
    const dirEl = document.getElementById("selectDirection");
    if (dirEl) dirEl.value = dirParam;
    ROUTE_STOPS = dirParam === 'IDA' ? VALID_IDA : VALID_VUELTA;
    populateStopsDropdowns();
  }
}

function checkPermissionsStatus() {
  const banner = document.getElementById("permissionBanner");
  if (!banner) return;
  if ("Notification" in window && Notification.permission === "granted") {
    banner.classList.add("hidden");
  } else {
    banner.classList.remove("hidden");
  }
}

async function requestSystemPermissions() {
  if ("Notification" in window && Notification.permission !== "granted") {
    try { await Notification.requestPermission(); } catch (e) {}
  }
  if ("serviceWorker" in navigator && "PushManager" in window) {
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.pushManager.getSubscription();
    } catch (e) {}
  }
  checkPermissionsStatus();
}

function expandSheetAndRecenter() {
  state.autoFollowMap = true;
  const btnRec = document.getElementById("btnRecenterMap");
  const sheet = document.getElementById("tripBottomSheet");
  if (btnRec) btnRec.classList.add("hidden-animated");
  if (sheet) sheet.classList.remove("minimized");
  focusMapOnBusAndNextStop();
}

function minimizeSheetOnMapExplore() {
  state.autoFollowMap = false;
  const btnRec = document.getElementById("btnRecenterMap");
  const sheet = document.getElementById("tripBottomSheet");
  if (btnRec) btnRec.classList.remove("hidden-animated");
  if (sheet) sheet.classList.add("minimized");
}

function initUI() {
  document.getElementById("btnThemeToggle")?.addEventListener("click", () => {
    applyTheme(document.body.classList.contains("dark-mode") ? "light" : "dark");
  });

  const speedSel = document.getElementById("selectSpeedUnit");
  if (speedSel) {
    speedSel.value = state.speedUnit;
    speedSel.addEventListener("change", (e) => {
      state.speedUnit = e.target.value;
      localStorage.setItem("speedUnit", state.speedUnit);
      updateUnitLabels();
      updateSetupSummary();
      updateClockAndETA();
    });
  }

  const langSel = document.getElementById("selectLanguage");
  if (langSel) {
    langSel.value = state.lang;
    langSel.addEventListener("change", (e) => {
      applyLanguage(e.target.value);
    });
  }

  document.getElementById("btnGrantPermissions")?.addEventListener("click", requestSystemPermissions);

  const nameInput = document.getElementById("inputName");
  if (nameInput) {
    nameInput.value = state.userName;
    nameInput.addEventListener("input", (e) => {
      state.userName = e.target.value.trim() || "Pasajero";
      localStorage.setItem("userName", state.userName);
      updateHeaderGreeting(null);
    });
  }

  document.getElementById("selectDirection")?.addEventListener("change", (e) => {
    state.direction = e.target.value;
    ROUTE_STOPS = state.direction === "IDA" ? VALID_IDA : VALID_VUELTA;
    state.userTouchedStartStop = false;
    populateStopsDropdowns();
    updateDepartureSchedule();
    updateSetupSummary();
  });

  document.getElementById("btnSwapDirection")?.addEventListener("click", () => {
    const newDir = state.direction === "IDA" ? "VUELTA" : "IDA";
    state.direction = newDir;
    const dirSel = document.getElementById("selectDirection");
    if (dirSel) dirSel.value = newDir;
    ROUTE_STOPS = newDir === "IDA" ? VALID_IDA : VALID_VUELTA;
    state.userTouchedStartStop = false;
    populateStopsDropdowns();
    updateDepartureSchedule();
    updateSetupSummary();
  });

  document.getElementById("selectStartStop")?.addEventListener("change", (e) => {
    state.userTouchedStartStop = true;
    state.startStopId = e.target.value;
    updateDepartureSchedule();
    updateSetupSummary();
  });

  document.getElementById("selectEndStop")?.addEventListener("change", (e) => {
    state.endStopId = e.target.value;
    updateSetupSummary();
  });

  document.getElementById("activeChangeEndStop")?.addEventListener("change", (e) => {
    state.endStopId = e.target.value;
    state.alert2StopsTriggered = false;
    state.alert1StopTriggered = false;
    state.alertArrivedTriggered = false;
    resetEtaSmoothing();
    saveActiveStateToStorage();
    updateClockAndETA();
    buildStaticStreetRoute();
  });

  populateStopsDropdowns();

  document.getElementById("btnStartTrip")?.addEventListener("click", () => {
    requestSystemPermissions();
    addRecentDestination(state.endStopId);
    startTrip();
  });

  document.getElementById("btnCancelTrip")?.addEventListener("click", cancelTrip);
  document.getElementById("btnFinishTrip")?.addEventListener("click", finishTrip);
  document.getElementById("btnSaveFavorite")?.addEventListener("click", saveFavoriteRoute);

  document.getElementById("btnClearRecentDestinations")?.addEventListener("click", () => {
    state.recentDestinations = [];
    localStorage.setItem("recentDestinations", JSON.stringify([]));
    renderRecentDestinations();
  });

  document.getElementById("btnClearFavorites")?.addEventListener("click", () => {
    state.favorites = [];
    localStorage.setItem("favorites", JSON.stringify([]));
    renderFavorites();
  });

  document.getElementById("btnClearHistory")?.addEventListener("click", () => {
    state.tripHistory = [];
    localStorage.setItem("tripHistory", JSON.stringify([]));
    renderTripHistory();
  });

  document.getElementById("btnToggleTelemetry")?.addEventListener("click", () => {
    const drawer = document.getElementById("telemetryDrawer");
    const btn = document.getElementById("btnToggleTelemetry");
    if (!drawer || !btn) return;
    const isHidden = drawer.classList.toggle("hidden");
    btn.innerText = isHidden ? t("details") : t("hide");
  });

  document.getElementById("sheetTopBar")?.addEventListener("click", () => {
    const sheet = document.getElementById("tripBottomSheet");
    if (!sheet) return;
    if (sheet.classList.contains("minimized")) {
      expandSheetAndRecenter();
    } else {
      minimizeSheetOnMapExplore();
    }
  });

  document.getElementById("btnRecenterMap")?.addEventListener("click", expandSheetAndRecenter);

  document.getElementById("compassContainer")?.addEventListener("click", openPedestrianModal);
  document.getElementById("btnClosePedestrianModal")?.addEventListener("click", () => {
    document.getElementById("pedestrianModal")?.classList.remove("active");
  });

  document.getElementById("btnHowItWorks")?.addEventListener("click", () => {
    document.getElementById("howItWorksModal")?.classList.add("active");
  });
  document.getElementById("btnCloseHowItWorks")?.addEventListener("click", () => {
    document.getElementById("howItWorksModal")?.classList.remove("active");
  });

  document.getElementById("btnFAQ")?.addEventListener("click", () => {
    document.getElementById("faqModal")?.classList.add("active");
  });
  document.getElementById("btnCloseFAQ")?.addEventListener("click", () => {
    document.getElementById("faqModal")?.classList.remove("active");
  });

  setInterval(() => {
    try { updateClockAndETA(); } catch (e) {}
  }, 1000);
  initPassiveGPS();
}

function initFullInteractiveMap() {
  if (typeof L === "undefined") return;
  if (fullMap) {
    setTimeout(() => fullMap.invalidateSize(), 150);
    return;
  }

  const startObj = ROUTE_STOPS[state.currentBaseIndex] || ROUTE_STOPS[0] || { lat: -33.3605, lng: -71.6649 };
  fullMap = L.map('fullMap', {
    zoomControl: false,
    attributionControl: false
  }).setView([startObj.lat, startObj.lng], 16);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(fullMap);

  stopsLayerGroup = L.layerGroup().addTo(fullMap);

  const initialSignal = evaluateGpsSignal(state.gpsAccuracy, state.isGpsLive, state.lang);
  const busIcon = L.divIcon({
    html: createBusPinSvg(initialSignal.color),
    className: '',
    iconSize: [48, 58],
    iconAnchor: [24, 55]
  });

  busMarker = L.marker([startObj.lat, startObj.lng], { icon: busIcon, zIndexOffset: 1000 }).addTo(fullMap);

  fullMap.on('dragstart zoomstart', () => {
    minimizeSheetOnMapExplore();
  });
}

function updateBusMarkerSignalVisual() {
  const sig = evaluateGpsSignal(state.gpsAccuracy, state.isGpsLive, state.lang);

  const headerDot = document.getElementById("headerGpsDot");
  const headerLbl = document.getElementById("headerGpsLabel");
  if (headerDot && headerLbl) {
    headerDot.className = `gps-dot ${sig.level}`;
    headerLbl.innerText = sig.label;
  }

  const activeDot = document.getElementById("activeGpsDot");
  const activeTxt = document.getElementById("activeGpsSignalText");
  if (activeDot && activeTxt) {
    activeDot.className = `gps-dot ${sig.level}`;
    activeTxt.innerText = sig.label;
  }

  if (busMarker && typeof L !== "undefined") {
    const newIcon = L.divIcon({
      html: createBusPinSvg(sig.color),
      className: '',
      iconSize: [48, 58],
      iconAnchor: [24, 55]
    });
    busMarker.setIcon(newIcon);
  }
}

async function buildStaticStreetRoute() {
  if (!fullMap || !stopsLayerGroup || typeof L === "undefined") return;

  const endIdx = ROUTE_STOPS.findIndex(s => s.id === state.endStopId);
  const finalIdx = endIdx >= state.currentBaseIndex ? endIdx : ROUTE_STOPS.length - 1;
  const fromIdx = Math.max(0, state.currentBaseIndex - 1);
  const tripStops = ROUTE_STOPS.slice(fromIdx, finalIdx + 1);

  if (tripStops.length < 2) {
    staticStreetCoords = [];
    if (routePolyline) fullMap.removeLayer(routePolyline);
    renderStopMarkersOnMap();
    return;
  }

  const stopWaypoints = tripStops.map(s => [s.lat, s.lng]);
  staticStreetCoords = await fetchStreetRouteCoordinates(stopWaypoints);

  if (!fullMap) return;
  if (routePolyline) fullMap.removeLayer(routePolyline);

  let initialDrawCoords = staticStreetCoords;
  if (state.lastLat && state.lastLng && staticStreetCoords.length > 2) {
    const snapNow = snapPointToPolyline(state.lastLat, state.lastLng, staticStreetCoords, 180);
    state.snappedLat = snapNow.lat;
    state.snappedLng = snapNow.lng;
    if (snapNow.snapped) {
      initialDrawCoords = [[snapNow.lat, snapNow.lng], ...staticStreetCoords.slice(snapNow.index + 1)];
    }
  }

  routePolyline = L.polyline(initialDrawCoords, {
    color: '#087E8B',
    weight: 6,
    opacity: 0.88,
    lineJoin: 'round'
  }).addTo(fullMap);

  renderStopMarkersOnMap();
}

function renderStopMarkersOnMap() {
  if (!fullMap || !stopsLayerGroup || typeof L === "undefined") return;
  stopsLayerGroup.clearLayers();

  const endIndex = ROUTE_STOPS.findIndex(s => s.id === state.endStopId);
  const finalIdx = endIndex >= state.currentBaseIndex ? endIndex : ROUTE_STOPS.length - 1;
  const remainingStops = ROUTE_STOPS.slice(state.currentBaseIndex, finalIdx + 1);

  remainingStops.forEach((stop, idx) => {
    const isNext = idx === 0;
    const isFinal = idx === remainingStops.length - 1;

    let markerHtml = '';
    let size = [16, 16];
    let anchor = [8, 8];

    if (isFinal) {
      markerHtml = `<div style="background:#EF4444; color:#fff; width:28px; height:28px; border-radius:50%; border:3px solid #fff; display:flex; align-items:center; justify-content:center; font-size:14px; box-shadow:0 3px 10px rgba(0,0,0,0.4);">🏁</div>`;
      size = [28, 28];
      anchor = [14, 14];
    } else if (isNext) {
      markerHtml = `<div style="background:#087E8B; width:20px; height:20px; border-radius:50%; border:3px solid #fff; box-shadow:0 0 12px #087E8B;"></div>`;
      size = [20, 20];
      anchor = [10, 10];
    } else {
      markerHtml = `<div style="background:#FFFFFF; width:13px; height:13px; border-radius:50%; border:3px solid #087E8B; box-shadow:0 2px 6px rgba(0,0,0,0.25);"></div>`;
      size = [13, 13];
      anchor = [6, 6];
    }

    const icon = L.divIcon({
      html: markerHtml,
      className: '',
      iconSize: size,
      iconAnchor: anchor
    });

    const m = L.marker([stop.lat, stop.lng], { icon }).addTo(stopsLayerGroup);
    const prefix = isFinal ? '🏁 ' : (isNext ? '📍 ' : '🚏 ');
    m.bindPopup(`<strong>${prefix}${stop.name}</strong>`);
  });
}

function focusMapOnBusAndNextStop() {
  if (!fullMap || !state.autoFollowMap || typeof L === "undefined") return;
  const targetStop = ROUTE_STOPS[state.currentBaseIndex];
  const busLat = state.snappedLat || state.lastLat;
  const busLng = state.snappedLng || state.lastLng;

  if (busLat && busLng && targetStop) {
    const bounds = L.latLngBounds([
      [busLat, busLng],
      [targetStop.lat, targetStop.lng]
    ]);
    fullMap.fitBounds(bounds, {
      paddingTopLeft: [40, 80],
      paddingBottomRight: [40, 320],
      maxZoom: 16
    });
  } else if (busLat && busLng) {
    fullMap.setView([busLat, busLng], 16);
  }
}

function updateHeaderGreeting(nearestStop) {
  const greeting = document.getElementById("headerGreeting");
  if (!greeting) return;
  if (nearestStop) {
    if (state.lang === "en") greeting.innerText = `Hi ${state.userName} · Near ${nearestStop.name}`;
    else if (state.lang === "pt") greeting.innerText = `Olá ${state.userName} · Perto de ${nearestStop.name}`;
    else greeting.innerText = `Hola ${state.userName} · Cerca de ${nearestStop.name}`;
  } else {
    if (state.lang === "en") greeting.innerText = `Hi, ${state.userName}!`;
    else if (state.lang === "pt") greeting.innerText = `Olá, ${state.userName}!`;
    else greeting.innerText = `¡Hola, ${state.userName}!`;
  }
}

function populateStopsDropdowns() {
  const selectStart = document.getElementById("selectStartStop");
  const selectEnd = document.getElementById("selectEndStop");
  if (!selectStart || !selectEnd || ROUTE_STOPS.length === 0) return;

  selectStart.innerHTML = "";
  selectEnd.innerHTML = "";

  ROUTE_STOPS.forEach((s) => {
    selectStart.appendChild(new Option(s.name, s.id));
    selectEnd.appendChild(new Option(s.name, s.id));
  });

  state.startStopId = ROUTE_STOPS[0].id;
  state.endStopId = ROUTE_STOPS[ROUTE_STOPS.length - 1].id;
  selectStart.value = state.startStopId;
  selectEnd.value = state.endStopId;

  updateSetupSummary();
}

function populateActiveChangeEndDropdown() {
  const select = document.getElementById("activeChangeEndStop");
  if (!select) return;
  select.innerHTML = "";
  const remaining = ROUTE_STOPS.slice(state.currentBaseIndex);
  remaining.forEach(s => { select.appendChild(new Option(s.name, s.id)); });
  select.value = state.endStopId;
}

function updateSetupSummary() {
  const startObj = ROUTE_STOPS.find(s => s.id === state.startStopId);
  const endObj = ROUTE_STOPS.find(s => s.id === state.endStopId);
  if (!startObj || !endObj) return;

  const startIdx = ROUTE_STOPS.findIndex(s => s.id === state.startStopId);
  const endIdx = ROUTE_STOPS.findIndex(s => s.id === state.endStopId);
  const stopsCount = Math.max(0, endIdx - startIdx);
  const kmDist = Math.max(0.1, calculateDistanceKm(startObj.lat, startObj.lng, endObj.lat, endObj.lng) * 1.25);
  const etaInfo = calculateEta(startObj, endObj, state.direction, null);

  const arrivalTime = new Date(new Date().getTime() + etaInfo.minutes * 60000);
  const elEta = document.getElementById("setupTripEta");
  const elStops = document.getElementById("setupTripStops");
  const elDist = document.getElementById("setupTripDist");

  if (elEta) elEta.innerText = `${arrivalTime.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}`;
  if (elStops) elStops.innerText = `${stopsCount}`;
  if (elDist) elDist.innerText = `${formatDistanceValue(kmDist)}`;
}

function addRecentDestination(stopId) {
  const stop = ROUTE_STOPS.find(s => s.id === stopId);
  if (!stop) return;
  state.recentDestinations = state.recentDestinations.filter(d => d.id !== stopId);
  state.recentDestinations.unshift({ id: stop.id, name: stop.name, direction: state.direction });
  if (state.recentDestinations.length > 5) state.recentDestinations.pop();
  localStorage.setItem("recentDestinations", JSON.stringify(state.recentDestinations));
  renderRecentDestinations();
}

function renderRecentDestinations() {
  const container = document.getElementById("recentDestinationsChips");
  const wrapper = document.getElementById("recentDestinationsContainer");
  if (!container || !wrapper) return;
  container.innerHTML = "";

  if (state.recentDestinations.length === 0) {
    wrapper.classList.add("hidden");
    return;
  }
  wrapper.classList.remove("hidden");

  state.recentDestinations.forEach(dest => {
    const chip = document.createElement("button");
    chip.className = "btn-secondary";
    chip.style.cssText = "padding: 8px 12px; font-size: 0.78rem; border-radius: 99px; min-height: 36px;";
    chip.innerText = `🎯 ${dest.name}`;
    chip.addEventListener("click", () => {
      state.direction = dest.direction;
      const dirEl = document.getElementById("selectDirection");
      if (dirEl) dirEl.value = dest.direction;
      ROUTE_STOPS = dest.direction === 'IDA' ? VALID_IDA : VALID_VUELTA;
      populateStopsDropdowns();
      const endEl = document.getElementById("selectEndStop");
      if (endEl) endEl.value = dest.id;
      state.endStopId = dest.id;
      updateSetupSummary();
      switchTab("tabInicio");
    });
    container.appendChild(chip);
  });
}

function saveFavoriteRoute() {
  const favInput = document.getElementById("favNameInput");
  const favName = (favInput ? favInput.value.trim() : "") || "Ruta Frecuente";
  state.favorites.push({
    id: Date.now(),
    name: favName,
    direction: state.direction,
    startStopId: state.startStopId,
    endStopId: state.endStopId
  });
  localStorage.setItem("favorites", JSON.stringify(state.favorites));
  if (favInput) favInput.value = "";
  renderFavorites();
}

function renderFavorites() {
  const container = document.getElementById("favoritesList");
  if (!container) return;
  container.innerHTML = "";
  if (state.favorites.length === 0) {
    container.innerHTML = `<div style="font-size:0.82rem; color:var(--text-muted);">${t("noFavsYet")}</div>`;
    return;
  }
  state.favorites.forEach(fav => {
    const item = document.createElement("div");
    item.style.cssText = "background:var(--surface-alt); padding:12px 14px; border-radius:16px; display:flex; justify-content:space-between; align-items:center;";
    item.innerHTML = `
      <div>
        <div style="font-size:0.95rem; font-weight:800;">${fav.name}</div>
        <div style="font-size:0.75rem; color:var(--secondary); font-weight:700;">${fav.direction === 'IDA' ? t('dirIda') : t('dirVuelta')}</div>
      </div>
      <button class="btn-secondary" style="padding:8px 14px; min-height:38px;">${t('useBtn')}</button>
    `;
    item.querySelector("button").addEventListener("click", () => {
      state.direction = fav.direction;
      const dirEl = document.getElementById("selectDirection");
      if (dirEl) dirEl.value = fav.direction;
      ROUTE_STOPS = fav.direction === 'IDA' ? VALID_IDA : VALID_VUELTA;
      populateStopsDropdowns();
      const startEl = document.getElementById("selectStartStop");
      const endEl = document.getElementById("selectEndStop");
      if (startEl) startEl.value = fav.startStopId;
      state.startStopId = fav.startStopId;
      state.userTouchedStartStop = true;
      if (endEl) endEl.value = fav.endStopId;
      state.endStopId = fav.endStopId;
      updateDepartureSchedule();
      updateSetupSummary();
      switchTab("tabInicio");
    });
    container.appendChild(item);
  });
}

function recordCompletedTrip(endStopObj) {
  const startObj = state.originStopObj || ROUTE_STOPS.find(s => s.id === state.startStopId) || ROUTE_STOPS[0] || { id: "", name: "Origen" };
  const endObj = endStopObj || ROUTE_STOPS.find(s => s.id === state.endStopId) || ROUTE_STOPS[ROUTE_STOPS.length - 1] || { id: "", name: "Destino" };
  const startDt = (state.tripStartTime instanceof Date && !isNaN(state.tripStartTime)) ? state.tripStartTime : new Date();
  const endDt = new Date();
  const durationFormatted = formatDurationHMS(endDt.getTime() - startDt.getTime());

  const record = {
    id: Date.now(),
    dateStr: startDt.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' }),
    startTimeStr: startDt.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }),
    endTimeStr: endDt.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }),
    durationStr: durationFormatted,
    startStopId: startObj.id,
    startStopName: startObj.name,
    endStopId: endObj.id,
    endStopName: endObj.name,
    direction: state.direction
  };

  state.tripHistory.unshift(record);
  if (state.tripHistory.length > 10) state.tripHistory = state.tripHistory.slice(0, 10);
  localStorage.setItem("tripHistory", JSON.stringify(state.tripHistory));
  renderTripHistory();
}

function renderTripHistory() {
  const container = document.getElementById("tripHistoryList");
  if (!container) return;
  container.innerHTML = "";

  if (state.tripHistory.length === 0) {
    container.innerHTML = `<div style="font-size:0.85rem; color:var(--text-muted); text-align:center; padding:16px 0;">${t("noTripsYet")}</div>`;
    return;
  }

  state.tripHistory.forEach(item => {
    const card = document.createElement("div");
    card.className = "history-card";
    const durText = item.durationStr ? `<span class="duration-pill">⏱️ ${item.durationStr}</span>` : '';
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
        <span style="font-size:0.75rem; font-weight:800; color:var(--secondary);">📅 ${item.dateStr}</span>
        ${durText}
      </div>
      <div style="font-size:0.85rem; line-height:1.45;">
        <div><strong>🟢 ${item.startTimeStr}</strong> · ${item.startStopName}</div>
        <div><strong>🏁 ${item.endTimeStr}</strong> · ${item.endStopName}</div>
      </div>
      <button class="btn-secondary" style="width:100%; margin-top:4px; min-height:38px; font-size:0.82rem;">${t("repeatTrip")}</button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      state.direction = item.direction;
      const dirEl = document.getElementById("selectDirection");
      if (dirEl) dirEl.value = item.direction;
      ROUTE_STOPS = item.direction === 'IDA' ? VALID_IDA : VALID_VUELTA;
      populateStopsDropdowns();
      const startEl = document.getElementById("selectStartStop");
      const endEl = document.getElementById("selectEndStop");
      if (startEl) startEl.value = item.startStopId;
      state.startStopId = item.startStopId;
      state.userTouchedStartStop = true;
      if (endEl) endEl.value = item.endStopId;
      state.endStopId = item.endStopId;
      updateDepartureSchedule();
      updateSetupSummary();
      switchTab("tabInicio");
    });

    container.appendChild(card);
  });
}

function saveActiveStateToStorage() {
  try {
    if (state.isTripActive) {
      const validDate = (state.tripStartTime instanceof Date && !isNaN(state.tripStartTime))
        ? state.tripStartTime
        : new Date();
      localStorage.setItem("activeTripState", JSON.stringify({
        direction: state.direction,
        startStopId: state.startStopId,
        endStopId: state.endStopId,
        originStopObj: state.originStopObj,
        isTripActive: true,
        currentBaseIndex: state.currentBaseIndex,
        atStop: state.atStop,
        tripStartTime: validDate.toISOString(),
        alert2StopsTriggered: state.alert2StopsTriggered,
        alert1StopTriggered: state.alert1StopTriggered,
        alertArrivedTriggered: state.alertArrivedTriggered
      }));
    } else {
      localStorage.removeItem("activeTripState");
    }
  } catch (e) {
    localStorage.removeItem("activeTripState");
  }
}

// Recuperación blindada: si el estado guardado está corrupto o incompleto, lo limpia y abre en Inicio
function restoreSessionSafely() {
  const saved = localStorage.getItem("activeTripState");
  if (!saved) return;

  try {
    const parsed = JSON.parse(saved);
    if (!parsed || parsed.isTripActive !== true || !parsed.tripStartTime) {
      localStorage.removeItem("activeTripState");
      return;
    }

    const parsedDate = new Date(parsed.tripStartTime);
    const dir = parsed.direction === "VUELTA" ? "VUELTA" : "IDA";
    const stopsList = dir === "IDA" ? VALID_IDA : VALID_VUELTA;
    const baseIdx = Number.isInteger(parsed.currentBaseIndex) ? parsed.currentBaseIndex : 0;

    if (isNaN(parsedDate.getTime()) || stopsList.length === 0 || baseIdx < 0 || baseIdx >= stopsList.length) {
      localStorage.removeItem("activeTripState");
      return;
    }

    // Si el viaje lleva más de 6 horas abierto, descartarlo automáticamente
    if ((Date.now() - parsedDate.getTime()) > 6 * 3600 * 1000) {
      localStorage.removeItem("activeTripState");
      return;
    }

    state.direction = dir;
    ROUTE_STOPS = stopsList;
    state.startStopId = parsed.startStopId || stopsList[0].id;
    state.endStopId = parsed.endStopId || stopsList[stopsList.length - 1].id;
    state.originStopObj = parsed.originStopObj || stopsList[baseIdx];
    state.currentBaseIndex = baseIdx;
    state.atStop = Boolean(parsed.atStop);
    state.tripStartTime = parsedDate;
    state.alert2StopsTriggered = Boolean(parsed.alert2StopsTriggered);
    state.alert1StopTriggered = Boolean(parsed.alert1StopTriggered);
    state.alertArrivedTriggered = Boolean(parsed.alertArrivedTriggered);
    state.isTripActive = true;

    enterActiveTripMode();
  } catch (e) {
    localStorage.removeItem("activeTripState");
    state.isTripActive = false;
    exitActiveTripMode();
  }
}

function enterActiveTripMode() {
  try {
    document.getElementById("mainShell")?.classList.add("hidden");
    document.getElementById("activeTripScreen")?.classList.remove("hidden");
    document.getElementById("tripBottomSheet")?.classList.remove("minimized");
    document.getElementById("btnRecenterMap")?.classList.add("hidden-animated");
    requestWakeLock();
    populateActiveChangeEndDropdown();
    initFullInteractiveMap();
    buildStaticStreetRoute();
    initGPS();
    updateClockAndETA();
  } catch (e) {
    localStorage.removeItem("activeTripState");
    state.isTripActive = false;
    exitActiveTripMode();
  }
}

function hasPassedStopVectorially(lat, lng, stopIdx) {
  if (stopIdx < 0 || stopIdx >= ROUTE_STOPS.length - 1) return false;
  const currStop = ROUTE_STOPS[stopIdx];
  const nextStop = ROUTE_STOPS[stopIdx + 1];

  const distToCurrM = calculateDistanceKm(lat, lng, currStop.lat, currStop.lng) * 1000;
  if (distToCurrM <= 60) return false;

  const cosLat = Math.cos(currStop.lat * Math.PI / 180);
  const vx = (nextStop.lng - currStop.lng) * cosLat;
  const vy = nextStop.lat - currStop.lat;
  const px = (lng - currStop.lng) * cosLat;
  const py = lat - currStop.lat;

  const dotProduct = vx * px + vy * py;
  const vLenSq = vx * vx + vy * vy;
  if (vLenSq === 0) return false;

  const progressT = dotProduct / vLenSq;
  return progressT > 0.08 && distToCurrM > 60;
}

function resolveProgressiveStopIndex(lat, lng, baseIdx) {
  let idx = baseIdx;

  let closestIdx = idx;
  let minDistanceM = Infinity;
  for (let i = idx; i < ROUTE_STOPS.length; i++) {
    const dM = calculateDistanceKm(lat, lng, ROUTE_STOPS[i].lat, ROUTE_STOPS[i].lng) * 1000;
    if (dM < minDistanceM) {
      minDistanceM = dM;
      closestIdx = i;
    }
  }
  if (closestIdx > idx) {
    idx = closestIdx;
  }

  while (idx < ROUTE_STOPS.length - 1 && hasPassedStopVectorially(lat, lng, idx)) {
    idx++;
  }

  return idx;
}

function syncGpsPositionToClosestStop() {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition((pos) => {
    state.lastLat = pos.coords.latitude;
    state.lastLng = pos.coords.longitude;
    state.gpsAccuracy = pos.coords.accuracy;
    state.isGpsLive = true;
    updateBusMarkerSignalVisual();

    const newIdx = resolveProgressiveStopIndex(state.lastLat, state.lastLng, state.currentBaseIndex);
    const stopObj = ROUTE_STOPS[newIdx];
    const distM = stopObj ? Math.round(calculateDistanceKm(state.lastLat, state.lastLng, stopObj.lat, stopObj.lng) * 1000) : 999;

    state.currentBaseIndex = newIdx;
    state.atStop = distM <= 45;

    saveActiveStateToStorage();
    populateActiveChangeEndDropdown();
    buildStaticStreetRoute();
    focusMapOnBusAndNextStop();
    updateClockAndETA();
  }, () => {
    state.isGpsLive = false;
    updateBusMarkerSignalVisual();
  }, { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 });
}

function updateDepartureSchedule() {
  const statusEl = document.getElementById("setupServiceStatus");
  const minsEl = document.getElementById("setupNextDepartureMinutes");
  if (!statusEl || !minsEl) return;

  const now = new Date();
  const currentMinOfDay = now.getHours() * 60 + now.getMinutes();
  const startMinBus = state.direction === "IDA" ? (7 * 60 + 12) : (6 * 60 + 0);
  const lastMinBus = 21 * 60 + 30;
  const startObj = ROUTE_STOPS.find(s => s.id === state.startStopId);
  const offsetMinsToStop = Math.max(0, (startObj ? startObj.stdMin : 0));

  if (currentMinOfDay < startMinBus + offsetMinsToStop) {
    const nextPassMin = startMinBus + offsetMinsToStop;
    statusEl.innerText = `Primer bus: ${Math.floor(nextPassMin/60)}:${String(Math.round(nextPassMin%60)).padStart(2,'0')} hrs`;
    minsEl.innerText = `En ${Math.round(nextPassMin - currentMinOfDay)} min`;
  } else if (currentMinOfDay > lastMinBus + offsetMinsToStop) {
    statusEl.innerText = "Fuera de horario habitual";
    minsEl.innerText = "-- min";
  } else {
    let nextDep = startMinBus;
    while ((nextDep + offsetMinsToStop) <= currentMinOfDay && nextDep <= lastMinBus) { nextDep += 15; }
    const nextPassMin = nextDep + offsetMinsToStop;
    minsEl.innerText = `En ${Math.max(1, Math.round(nextPassMin - currentMinOfDay))} min`;
    statusEl.innerText = `~15 min`;
  }
}

function calculateBearing(lat1, lon1, lat2, lon2) {
  const y = Math.sin((lon2 - lon1) * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180);
  const x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) -
            Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos((lon2 - lon1) * Math.PI / 180);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

function updateCompass(userLat, userLng) {
  const startObj = ROUTE_STOPS.find(s => s.id === state.startStopId);
  if (!startObj) return;
  const distMeters = Math.round(calculateDistanceKm(userLat, userLng, startObj.lat, startObj.lng) * 1000);
  const arrow = document.getElementById("compassArrow");
  const title = document.getElementById("compassTitle");
  const desc = document.getElementById("compassDesc");
  if (arrow) arrow.style.transform = `rotate(${calculateBearing(userLat, userLng, startObj.lat, startObj.lng)}deg)`;
  if (title) title.innerText = `${startObj.name}`;
  if (desc) desc.innerText = `${distMeters} m`;
}

function openPedestrianModal() {
  if (typeof L === "undefined") return;
  document.getElementById("pedestrianModal")?.classList.add("active");
  if (!pedestrianMap) {
    pedestrianMap = L.map('pedestrianMap').setView([-33.3605, -71.6649], 17);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(pedestrianMap);
    pedestrianPersonMarker = L.marker([-33.3605, -71.6649], {
      icon: L.divIcon({ html: '🚶‍♂️', className: '', iconSize: [26, 26] })
    }).addTo(pedestrianMap);
    pedestrianStopMarker = L.marker([-33.3605, -71.6649], {
      icon: L.divIcon({ html: '📍', className: '', iconSize: [26, 26] })
    }).addTo(pedestrianMap);
  }
  const startObj = ROUTE_STOPS.find(s => s.id === state.startStopId);
  if (startObj) pedestrianStopMarker.setLatLng([startObj.lat, startObj.lng]);
  if (state.lastLat && state.lastLng && startObj) {
    pedestrianPersonMarker.setLatLng([state.lastLat, state.lastLng]);
    pedestrianMap.fitBounds([[state.lastLat, state.lastLng], [startObj.lat, startObj.lng]], { padding: [40, 40] });
  }
  setTimeout(() => { pedestrianMap.invalidateSize(); }, 300);
}

function initPassiveGPS() {
  if ("geolocation" in navigator) {
    navigator.geolocation.watchPosition((pos) => {
      state.lastLat = pos.coords.latitude;
      state.lastLng = pos.coords.longitude;
      state.gpsAccuracy = pos.coords.accuracy;
      state.isGpsLive = true;
      updateBusMarkerSignalVisual();

      if (!state.isTripActive) {
        updateCompass(state.lastLat, state.lastLng);
        if (pedestrianPersonMarker && pedestrianMap) pedestrianPersonMarker.setLatLng([state.lastLat, state.lastLng]);
        let nearestStop = null, minDist = 999;
        ROUTE_STOPS.forEach((s) => {
          const d = calculateDistanceKm(state.lastLat, state.lastLng, s.lat, s.lng);
          if (d < minDist) { minDist = d; nearestStop = s; }
        });
        if (minDist <= 0.25 && nearestStop) {
          updateHeaderGreeting(nearestStop);
          if (!state.userTouchedStartStop) {
            state.currentBaseIndex = ROUTE_STOPS.findIndex(s => s.id === nearestStop.id);
            const startSel = document.getElementById("selectStartStop");
            if (startSel) startSel.value = nearestStop.id;
            state.startStopId = nearestStop.id;
            updateSetupSummary();
          }
        } else {
          updateHeaderGreeting(null);
        }
      }
    }, () => {
      state.isGpsLive = false;
      updateBusMarkerSignalVisual();
    }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 6000 });
  }
}

function startTrip() {
  resetEtaSmoothing();
  state.isTripActive = true;
  state.autoFollowMap = true;
  state.tripStartTime = new Date();
  state.totalSpeedReadings = 0;
  state.sumSpeedReadings = 0;
  state.currentSpeedKmh = 0;
  state.avgSpeedKmh = 0;
  state.alert2StopsTriggered = false;
  state.alert1StopTriggered = false;
  state.alertArrivedTriggered = false;

  const startSel = document.getElementById("selectStartStop");
  const endSel = document.getElementById("selectEndStop");
  if (startSel) state.startStopId = startSel.value;
  if (endSel) state.endStopId = endSel.value;

  const baseIndex = ROUTE_STOPS.findIndex(s => s.id === state.startStopId);
  state.currentBaseIndex = baseIndex !== -1 ? baseIndex : 0;
  state.originStopObj = ROUTE_STOPS[state.currentBaseIndex];

  if (state.lastLat && state.lastLng && state.originStopObj) {
    const startDistM = Math.round(calculateDistanceKm(state.lastLat, state.lastLng, state.originStopObj.lat, state.originStopObj.lng) * 1000);
    state.atStop = startDistM <= 45;
  } else {
    state.atStop = true;
  }

  saveActiveStateToStorage();
  enterActiveTripMode();
}

function initGPS() {
  if ("geolocation" in navigator) {
    if (state.watchPositionId) navigator.geolocation.clearWatch(state.watchPositionId);
    state.watchPositionId = navigator.geolocation.watchPosition((pos) => {
      state.isGpsLive = true;
      state.gpsAccuracy = pos.coords.accuracy;
      state.lastLat = pos.coords.latitude;
      state.lastLng = pos.coords.longitude;
      updateBusMarkerSignalVisual();

      state.currentSpeedKmh = pos.coords.speed ? (pos.coords.speed * 3.6) : 0;
      const elCurr = document.getElementById("gpsCurrentSpeed");
      if (elCurr) elCurr.innerText = `${formatSpeed(state.currentSpeedKmh)}`;

      if (state.currentSpeedKmh > 0) {
        state.sumSpeedReadings += state.currentSpeedKmh;
        state.totalSpeedReadings++;
        state.avgSpeedKmh = state.sumSpeedReadings / state.totalSpeedReadings;
        const elAvg = document.getElementById("gpsAvgSpeed");
        if (elAvg) elAvg.innerText = `${formatSpeed(state.avgSpeedKmh)}`;
      }

      const progressiveIdx = resolveProgressiveStopIndex(state.lastLat, state.lastLng, state.currentBaseIndex);
      let stopIndexChanged = false;
      if (progressiveIdx > state.currentBaseIndex) {
        state.currentBaseIndex = progressiveIdx;
        state.atStop = false;
        stopIndexChanged = true;
        saveActiveStateToStorage();
        populateActiveChangeEndDropdown();
        buildStaticStreetRoute();
      }

      const snapped = snapPointToPolyline(state.lastLat, state.lastLng, staticStreetCoords, 180);
      state.snappedLat = snapped.lat;
      state.snappedLng = snapped.lng;

      if (busMarker) {
        busMarker.setLatLng([state.snappedLat, state.snappedLng]);
      }

      if (routePolyline && snapped.snapped && staticStreetCoords.length > 2) {
        const remainingPoly = [[state.snappedLat, state.snappedLng], ...staticStreetCoords.slice(snapped.index + 1)];
        routePolyline.setLatLngs(remainingPoly);
      }

      let targetStop = ROUTE_STOPS[state.currentBaseIndex];
      if (!targetStop) return;
      let distToTarget = Math.round(calculateDistanceKm(state.lastLat, state.lastLng, targetStop.lat, targetStop.lng) * 1000);

      if (state.atStop) {
        if (distToTarget > 65) {
          state.atStop = false;
          if (state.currentBaseIndex < ROUTE_STOPS.length - 1) {
            state.currentBaseIndex++;
            stopIndexChanged = true;
            saveActiveStateToStorage();
            populateActiveChangeEndDropdown();
            buildStaticStreetRoute();
          }
        }
      } else {
        if (distToTarget <= 45) {
          state.atStop = true;
        }
      }

      targetStop = ROUTE_STOPS[state.currentBaseIndex];
      if (!targetStop) return;
      distToTarget = Math.round(calculateDistanceKm(state.lastLat, state.lastLng, targetStop.lat, targetStop.lng) * 1000);

      const dynamicLabel = document.getElementById("stopDynamicLabel");
      const distanceContainer = document.getElementById("activeNextStopDistance");
      const statusCard = document.getElementById("stopStatusCard");
      const nextStopNameEl = document.getElementById("activeNextStopName");
      const miniStopEl = document.getElementById("miniStopPreview");

      if (nextStopNameEl) nextStopNameEl.innerText = targetStop.name;
      if (miniStopEl) miniStopEl.innerText = `${state.atStop ? '🛑' : '➡'} ${targetStop.name}`;

      if (dynamicLabel && distanceContainer && statusCard) {
        if (state.atStop) {
          dynamicLabel.innerText = t("currentStopTag");
          dynamicLabel.style.color = "#35B779";
          statusCard.style.borderLeftColor = "#35B779";
          distanceContainer.innerText = t("atStopText");
        } else if (distToTarget <= 150) {
          dynamicLabel.innerText = t("approachingStopTag");
          dynamicLabel.style.color = "#F5A623";
          statusCard.style.borderLeftColor = "#F5A623";
          distanceContainer.innerText = `${distToTarget} m`;
        } else {
          dynamicLabel.innerText = t("nextStopTag");
          dynamicLabel.style.color = "#087E8B";
          statusCard.style.borderLeftColor = "#087E8B";
          distanceContainer.innerText = `${distToTarget} m`;
        }
      }

      const endIndex = ROUTE_STOPS.findIndex(s => s.id === state.endStopId);
      const rawDiff = endIndex - state.currentBaseIndex;
      const stopsRemaining = Math.max(0, state.atStop ? rawDiff : (rawDiff + 1));
      const destStopName = ROUTE_STOPS[endIndex] ? ROUTE_STOPS[endIndex].name : "";
      const sheet = document.getElementById("tripBottomSheet");

      if (sheet) sheet.classList.remove("alert-approaching", "alert-arrived");

      if (stopsRemaining === 0 && state.atStop) {
        if (sheet) sheet.classList.add("alert-arrived");
        if (dynamicLabel) dynamicLabel.innerText = t("getOffHereTag");
        if (!state.alertArrivedTriggered) {
          state.alertArrivedTriggered = true;
          playAlertBeep(880, 0.8);
          triggerSystemNotification(t("getOffHereTag"), destStopName, [500, 200, 500, 200, 500]);
        }
      } else if (stopsRemaining === 1 && !state.atStop) {
        if (sheet) sheet.classList.add("alert-approaching");
        if (dynamicLabel) dynamicLabel.innerText = t("prepNextTag");
        if (!state.alert1StopTriggered) {
          state.alert1StopTriggered = true;
          playAlertBeep(660, 0.5);
          triggerSystemNotification(t("prepNextTag"), destStopName, [400, 150, 400]);
        }
      } else if (stopsRemaining === 2 && !state.atStop) {
        if (sheet) sheet.classList.add("alert-approaching");
        if (dynamicLabel) dynamicLabel.innerText = t("prep2StopsTag");
        if (!state.alert2StopsTriggered) {
          state.alert2StopsTriggered = true;
          playAlertBeep(440, 0.3);
          triggerSystemNotification(t("prep2StopsTag"), destStopName, [200, 100, 200]);
        }
      }

      if (stopIndexChanged || state.autoFollowMap) {
        focusMapOnBusAndNextStop();
      }
    }, () => {
      state.isGpsLive = false;
      updateBusMarkerSignalVisual();
    }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 6000 });
  }
}

function updateClockAndETA() {
  if (!state.isTripActive) { updateDepartureSchedule(); return; }

  const endObj = ROUTE_STOPS.find(s => s.id === state.endStopId);
  const currObj = ROUTE_STOPS[state.currentBaseIndex];
  const endIndex = ROUTE_STOPS.findIndex(s => s.id === state.endStopId);
  const rawDiff = endIndex - state.currentBaseIndex;
  const stopsRemaining = Math.max(0, state.atStop ? rawDiff : (rawDiff + 1));

  const busLat = state.snappedLat || state.lastLat || (currObj ? currObj.lat : 0);
  const busLng = state.snappedLng || state.lastLng || (currObj ? currObj.lng : 0);
  const kmLeft = endObj ? Math.max(0.1, calculateDistanceKm(busLat, busLng, endObj.lat, endObj.lng) * 1.25) : 0;

  const etaResult = calculateEta(currObj, endObj, state.direction, {
    tripStartTime: state.tripStartTime,
    originStop: state.originStopObj
  });

  const etaTime = new Date(new Date().getTime() + etaResult.minutes * 60000);
  const formattedEta = etaTime.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });

  const elEtaBox = document.getElementById("etaBoxTime");
  const elMiniEta = document.getElementById("miniEtaPreview");
  const elStopsLeft = document.getElementById("topStopsLeft");
  if (elEtaBox) elEtaBox.innerText = formattedEta;
  if (elMiniEta) elMiniEta.innerText = formattedEta;
  if (elStopsLeft) elStopsLeft.innerText = stopsRemaining;

  const unitStr = state.speedUnit === "mph" ? "mi" : "km";
  const elDistRem = document.getElementById("etaDistRemainingText");
  if (elDistRem) elDistRem.innerText = `${formatDistanceValue(kmLeft)} ${unitStr} ${t("remainingWord")}`;

  const elTimeLeft = document.getElementById("etaTimeLeft");
  if (elTimeLeft) {
    elTimeLeft.innerText = etaResult.minutes >= 60
      ? `${Math.floor(etaResult.minutes / 60)}h ${etaResult.minutes % 60}m`
      : `${etaResult.minutes} min`;
  }

  const badge = document.getElementById("punctualityBadge");
  if (badge) {
    badge.className = "punctuality-badge";
    if (etaResult.status === "early") {
      badge.classList.add("punctuality-early");
      badge.innerText = `${t("early")} (${Math.abs(etaResult.deltaMinutes)} min)`;
    } else if (etaResult.status === "delayed") {
      badge.classList.add("punctuality-delayed");
      badge.innerText = `${t("delayed")} (+${etaResult.deltaMinutes} min)`;
    } else {
      badge.classList.add("punctuality-ontime");
      badge.innerText = t("ontime");
    }
  }

  const elSeg = document.getElementById("segmentTime");
  if (elSeg && state.tripStartTime) {
    elSeg.innerText = `${Math.max(1, Math.round((new Date() - state.tripStartTime) / 60000))}`;
  }
}

function cancelTrip() {
  state.isTripActive = false;
  saveActiveStateToStorage();
  exitActiveTripMode();
  try {
    if (state.watchPositionId) navigator.geolocation.clearWatch(state.watchPositionId);
    releaseWakeLock();
    resetEtaSmoothing();
  } catch (e) {}
}

function finishTrip() {
  const endObj = ROUTE_STOPS[state.currentBaseIndex] || ROUTE_STOPS.find(s => s.id === state.endStopId);
  try { recordCompletedTrip(endObj); } catch (e) {}

  state.isTripActive = false;
  saveActiveStateToStorage();
  exitActiveTripMode();

  const toast = document.getElementById("toastNotification");
  const toastMsg = document.getElementById("toastMessage");
  if (toast && toastMsg) {
    toastMsg.innerText = `${endObj ? endObj.name : ''}`;
    toast.classList.add("active");
    setTimeout(() => { toast.classList.remove("active"); }, 4000);
  }

  try {
    if (state.watchPositionId) navigator.geolocation.clearWatch(state.watchPositionId);
    releaseWakeLock();
    resetEtaSmoothing();
  } catch (e) {}
}

function exitActiveTripMode() {
  state.userTouchedStartStop = false;
  document.getElementById("activeTripScreen")?.classList.add("hidden");
  document.getElementById("mainShell")?.classList.remove("hidden");
  switchTab("tabInicio");
  updateHeaderGreeting(null);
  updateSetupSummary();
}
