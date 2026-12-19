
import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "./LandingPage.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const ITEMS_PER_PAGE = 12;

function getDistanceKm(from, to) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = toRadians(to.latitude - from.latitude);
  const longitudeDifference = toRadians(to.longitude - from.longitude);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function getDocumentLanguage() {
  return document.documentElement.dataset.upajLanguage === "en" ? "en" : "hi";
}

function LocationName({ location, coordinates }) {
  const [language, setLanguage] = useState(getDocumentLanguage);
  const [placeName, setPlaceName] = useState("");
  const [status, setStatus] = useState(() =>
    getDocumentLanguage() === "en"
      ? "Getting the location name..."
      : "स्थान का नाम प्राप्त हो रहा है..."
  );

  useEffect(() => {
    const updateLanguage = () => setLanguage(getDocumentLanguage());
    const observer = new MutationObserver(updateLanguage);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-upaj-language"],
    });
    updateLanguage();

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let isActive = true;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    const loadingStatus =
      language === "en"
        ? "Getting the location name..."
        : "स्थान का नाम प्राप्त हो रहा है...";
    setPlaceName("");
    setStatus(loadingStatus);

    fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${location.latitude}&longitude=${location.longitude}&localityLanguage=${language}`,
      { signal: controller.signal }
    )
      .then((res) => {
        if (!res.ok) throw new Error("Location lookup failed.");
        return res.json();
      })
      .then((data) => {
        if (!isActive) return;

        const name = [data.locality, data.city, data.principalSubdivision, data.countryName]
          .filter(Boolean)
          .join(", ");

        if (name) {
          setPlaceName(name);
          setStatus("");
        } else {
          setStatus(
            language === "en"
              ? "Location name is not available."
              : "स्थान का नाम उपलब्ध नहीं है।"
          );
        }
      })
      .catch((error) => {
        if (isActive) {
          const status =
            error?.name === "AbortError"
              ? language === "en"
                ? "Location lookup timed out."
                : "स्थान खोजने में समय लगा।"
              : language === "en"
                ? "Could not get the location name."
                : "स्थान का नाम प्राप्त नहीं हो सका।";

          setStatus(status);
        }
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });

    return () => {
      isActive = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [language, location.latitude, location.longitude]);

  return (
    <p className="distance-filter-help notranslate" translate="no" aria-live="polite">
      {language === "en" ? "Your current location:" : "आपकी वर्तमान लोकेशन:"}{" "}
      {placeName || status} ({coordinates})
    </p>
  );
}

function LocationDisplay({ location }) {
  const coordinates = `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`;

  return <LocationName location={location} coordinates={coordinates} />;
}

function CropCard({ item, onChat }) {
  return (
    <article className="card">

      <div className="card-top">
        <h3>{item.crop}</h3>
        <p className="price">
          ₹{item.pricePerKg} <span>/किलो</span>
        </p>
      </div>

      <p className="meta">
        किसान: {item.farmer}
      </p>

      <p className="meta">
        गाँव: {item.village}
      </p>

      {item.distanceKm !== undefined && (
        <p className="meta">दूरी: {item.distanceKm.toFixed(1)} किमी</p>
      )}

      <p className="meta">
        मात्रा: {item.qtyKg} किलो
      </p>

      {item.description && (
        <p className="meta">{item.description}</p>
      )}

      <span className="badge">
        तैयार: {item.ready}
      </span>

      <button
        className="chat-button"
        type="button"
        onClick={() => onChat(item)}
        disabled={!item.farmer_id}
      >
         बात करें
      </button>

    </article>
  );
}

export default function App() {

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showTestingNotice, setShowTestingNotice] = useState(true);

  const navigate = useNavigate();

  const [selectedRange, setSelectedRange] = useState("all");
  const [userLocation, setUserLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [isLoggedIn, setIsLoggedIn] = useState(
    Boolean(localStorage.getItem("access_token"))
  );

  // Fetch all farmers' products
  useEffect(() => {

    const fetchProducts = async () => {

      try {

        setLoading(true);

        const response = await fetch(`${API_BASE_URL}/api/products_all`);

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Products load failed");
        }

        setProducts(data);

      } catch (err) {

        setError(err.message);

      } finally {

        setLoading(false);

      }
    };

    fetchProducts();

  }, []);

  // Login state
  useEffect(() => {

    const updateLoginState = () => {
      setIsLoggedIn(Boolean(localStorage.getItem("access_token")));
    };

    window.addEventListener("storage", updateLoginState);

    return () => {
      window.removeEventListener("storage", updateLoginState);
    };

  }, []);

  // Logout
  const handleLogout = () => {

    localStorage.removeItem("token");
    localStorage.removeItem("access_token");
    localStorage.removeItem("auth");
    localStorage.removeItem("user");

    sessionStorage.clear();

    setIsLoggedIn(false);

    navigate("/", { replace: true });

  };

  // Chat with farmer
  const handleChat = (item) => {

    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    navigate(`/new-chat/${item.farmer_id}`, {
      state: {
        productId: item.id,
        farmerName: item.farmer,
        productName: item.crop
      }
    });

  };

  const handleRangeSelect = (range) => {
    setCurrentPage(1);
    setLocationStatus("");

    if (range === "all") {
      setSelectedRange("all");
      return;
    }

    if (userLocation) {
      setSelectedRange(range);
      return;
    }

    if (!navigator.geolocation) {
      setLocationStatus("यह browser आपकी location support नहीं करता।");
      return;
    }

    setLocationStatus("आस-पास की फसलें दिखाने के लिए location प्राप्त हो रही है...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setSelectedRange(range);
        setLocationStatus("");
      },
      (geoError) => {
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setLocationStatus("पास की फसलें देखने के लिए location permission allow करें।");
        } else if (geoError.code === geoError.TIMEOUT) {
          setLocationStatus("Location मिलने में समय लगा। कृपया फिर कोशिश करें।");
        } else {
          setLocationStatus("आपकी location प्राप्त नहीं हो सकी।");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
      }
    );
  };

  const filteredProducts =
    selectedRange === "all"
      ? products
      : products
          .filter(
            (item) =>
              userLocation &&
              item.latitude !== null &&
              item.latitude !== undefined &&
              item.longitude !== null &&
              item.longitude !== undefined &&
              Number.isFinite(Number(item.latitude)) &&
              Number.isFinite(Number(item.longitude)) &&
              Number(item.latitude) >= -90 &&
              Number(item.latitude) <= 90 &&
              Number(item.longitude) >= -180 &&
              Number(item.longitude) <= 180
          )
          .map((item) => ({
            ...item,
            distanceKm: getDistanceKm(userLocation, {
              latitude: Number(item.latitude),
              longitude: Number(item.longitude),
            }),
          }))
          .filter((item) => item.distanceKm <= Number(selectedRange))
          .sort((first, second) => first.distanceKm - second.distanceKm);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const shown = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="page">

      {showTestingNotice && (
        <aside className="testing-notice notranslate" translate="no" role="status">
          <div>
            <p lang="hi">
              यह वेबसाइट अभी परीक्षण और विकास के चरण में है। इसका उपयोग करते समय
              कुछ त्रुटियाँ आ सकती हैं।
            </p>
            <p lang="en">
              This website is currently in the testing and development phase.
              You may encounter errors while using it.
            </p>
          </div>
          <button
            type="button"
            className="testing-notice-close"
            onClick={() => setShowTestingNotice(false)}
            aria-label="Close notice / सूचना बंद करें"
          >
            ×
          </button>
        </aside>
      )}

      <header className="header">
        <div className="header-inner">

          <div className="brand">
            <h1>UpajInfo</h1>
            <p>गाँव की अपनी मंडी</p>
          </div>

          <nav className="navbar" aria-label="मुख्य नेविगेशन">

            {isLoggedIn ? (
              <>
                <NavLink to="/" end className="nav-link">
                  Home
                </NavLink>

                <NavLink to="/chats" className="nav-link">
                  Chats
                </NavLink>

                <NavLink to="/products" className="nav-link">
                  Your Products
                </NavLink>

                <button
                  className="logout-button"
                  onClick={handleLogout}
                  type="button"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="nav-link login-nav-button">
                  Login
                </NavLink>

                <NavLink to="/register" className="nav-link login-nav-button">
                  Register
                </NavLink>
                  <NavLink to="/about" className="nav-link login-nav-button">
                  About us
                </NavLink>
              </>
            )}

          </nav>
        </div>
      </header>

      <main className="container">

        <section>
          <h2>आपके आस-पास उगी फ़सल</h2>

          <div className="distance-filter" aria-label="दूरी के अनुसार फसलें फ़िल्टर करें">
            <span className="distance-filter-label">दूरी चुनें:</span>
            <button
              type="button"
              className="distance-filter-button"
              aria-pressed={selectedRange === "all"}
              onClick={() => handleRangeSelect("all")}
            >
              All
            </button>
            {[1, 5, 10].map((range) => (
              <button
                key={range}
                type="button"
                className="distance-filter-button"
                aria-pressed={selectedRange === range}
                onClick={() => handleRangeSelect(range)}
              >
                {range} km
              </button>
            ))}
          </div>
          {userLocation && <LocationDisplay location={userLocation} />}
          {locationStatus && <p className="empty" role="status">{locationStatus}</p>}

          {loading ? (
            <p>Loading products...</p>
          ) : error ? (
            <p className="empty">{error}</p>
          ) : shown.length === 0 ? (
            <p className="empty">
              {selectedRange === "all"
                ? "अभी कोई किसान product upload नहीं किया है।"
                : `${selectedRange} km के अंदर कोई फसल नहीं मिली।`}
            </p>
          ) : (
            <>
              <div className="grid">
                {shown.map((item) => (
                  <CropCard
                    key={item.id}
                    item={item}
                    onChat={handleChat}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <nav className="pagination" aria-label="फसल पेज">
                  <button
                    type="button"
                    className="distance-filter-button"
                    onClick={() => setCurrentPage((page) => page - 1)}
                    disabled={currentPage === 1}
                  >
                    पिछला
                  </button>
                  <span>
                    पेज {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    className="distance-filter-button"
                    onClick={() => setCurrentPage((page) => page + 1)}
                    disabled={currentPage === totalPages}
                  >
                    अगला
                  </button>
                </nav>
              )}
            </>
          )}

        </section>

        <section className="mission">
          <h2>Our Mission</h2>

          <p>
            स्थानीय उपज को स्थानीय लोगों तक पहुँचाना, कृषि उत्पादों की
              उपलब्धता और कीमतों में पारदर्शिता लाना तथा किसानों और
              खरीदारों के बीच सीधा संपर्क स्थापित करना हमारा मिशन है।
              हम स्थानीय कृषि को बढ़ावा देकर किसानों और खरीदारों दोनों
              के लिए एक सुविधाजनक और लाभकारी बाजार तैयार करना चाहते हैं।
          </p>

        </section>

      </main>

      <footer className="footer">
        © UpajInfo
      </footer>

    </div>
  );
}
