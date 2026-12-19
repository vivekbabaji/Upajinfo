
import { useState } from "react";
import { Link } from "react-router-dom";
import { GoogleMap, MarkerF, useJsApiLoader } from "@react-google-maps/api";
import "./Login.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const libraries = [];
const mapContainerStyle = {
  width: "100%",
  height: "300px",
  borderRadius: "10px",
};
const defaultCenter = {
  lat: 22.9734,
  lng: 78.6569,
};

export default function Register() {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [occupation, setOccupation] = useState("farmer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [locationAccuracy, setLocationAccuracy] = useState(null);
  const [locationStatus, setLocationStatus] = useState("");
  const [mapCenter, setMapCenter] = useState(defaultCenter);

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: GOOGLE_MAPS_API_KEY || "",
    libraries,
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setHasError(false);

    if (latitude === null || longitude === null) {
      setHasError(true);
      setMessage("Register करने से पहले सटीक location detect करें।");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          address: address.trim(),
          occupation,
          email: email.trim(),
          password,
          latitude,
          longitude,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        const detail =
          typeof result.detail === "string"
            ? result.detail
            : "Registration failed.";

        throw new Error(detail);
      }

      setMessage("Registration सफल रहा।");
      setName("");
      setAddress("");
      setEmail("");
      setPassword("");
      setOccupation("farmer");
      setLatitude(null);
      setLongitude(null);
      setLocationAccuracy(null);
      setLocationStatus("");
      setMapCenter(defaultCenter);
    } catch (error) {
      setHasError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Registration request पूरी नहीं हो सकी।"
      );
    } finally {
      setIsSubmitting(false);
    }
  };
 
  const detectLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus("यह browser location support नहीं करता।");
      return;
    }

    setLocationStatus("सटीक location प्राप्त की जा रही है...");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const accuracy = position.coords.accuracy;

        setLatitude(lat);
        setLongitude(lng);
        setLocationAccuracy(accuracy);
        setMapCenter({ lat, lng });

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=hi,en`
          );

          if (!response.ok) {
            throw new Error("Reverse geocoding failed");
          }

          const result = await response.json();

          if (result.display_name) {
            setAddress(result.display_name);
            setLocationStatus(
              `Address detected · Accuracy लगभग ${Math.round(accuracy)} मीटर`
            );
          } else {
            setLocationStatus(
              `Coordinates detected · Accuracy लगभग ${Math.round(accuracy)} मीटर`
            );
          }
        } catch {
          setLocationStatus(
            `Coordinates detected · Accuracy लगभग ${Math.round(accuracy)} मीटर`
          );
        }
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setLocationStatus("Location permission allow करें।");
        } else if (error.code === error.TIMEOUT) {
          setLocationStatus("Location मिलने में समय लग रहा है; बाहर खुले क्षेत्र में फिर कोशिश करें।");
        } else {
          setLocationStatus("सटीक location प्राप्त नहीं हो सकी।");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
      }
    );
  };

  const handleMapClick = (event) => {
    if (!event.latLng) return;

    const lat = event.latLng.lat();
    const lng = event.latLng.lng();

    setLatitude(lat);
    setLongitude(lng);
    setLocationAccuracy(null);
    setMapCenter({ lat, lng });
    setLocationStatus("Map पर pin से location चुनी गई।");

    fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=hi,en`
    )
      .then((response) => {
        if (!response.ok) throw new Error("Reverse geocoding failed");
        return response.json();
      })
      .then((result) => {
        if (result.display_name) {
          setAddress(result.display_name);
          setLocationStatus("Map पर चुने हुए स्थान का address भर दिया गया।");
        }
      })
      .catch(() => {
        setLocationStatus("Map पर pin चुनी गई; address lookup उपलब्ध नहीं रहा।");
      });
  };

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="register-title">
        <Link className="login-brand" to="/">
          Upaj Info
        </Link>

        <h1 id="register-title">नया खाता बनाएँ</h1>
        <p className="login-subtitle">
          रजिस्टर करने के लिए अपनी जानकारी भरें।
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="register-name">नाम</label>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
          <label htmlFor="register-email">ईमेल</label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="register-password">पासवर्ड</label>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
<label htmlFor="register-address">पता</label>

<textarea
  id="register-address"
  name="address"
  autoComplete="street-address"
  rows="3"
  value={address}
  onChange={(event) => setAddress(event.target.value)}
  required
/>

          <button type="button" onClick={detectLocation}>
            Detect My Current Location
          </button>

          {locationStatus && <p role="status">{locationStatus}</p>}

          {loadError && (
            <p role="alert">
              Google Map load नहीं हुआ। API key और Maps JavaScript API check करें।
            </p>
          )}

          {!isLoaded && !loadError && <p>Map load हो रहा है...</p>}

          {isLoaded && (
            <GoogleMap
              mapContainerStyle={mapContainerStyle}
              center={mapCenter}
              zoom={latitude !== null && longitude !== null ? 15 : 5}
              onClick={handleMapClick}
            >
              {latitude !== null && longitude !== null && (
                <MarkerF
                  position={{ lat: latitude, lng: longitude }}
                  draggable
                  onDragEnd={handleMapClick}
                />
              )}
            </GoogleMap>
          )}

          {latitude !== null && longitude !== null && (
            <p>
              Location: {latitude.toFixed(6)}, {longitude.toFixed(6)}
              {locationAccuracy !== null &&
                ` · Accuracy: ${Math.round(locationAccuracy)} m`}
            </p>
          )}



          <label htmlFor="register-occupation">Occupation</label>
          <select
            id="register-occupation"
            name="occupation"
            value={occupation}
            onChange={(event) => setOccupation(event.target.value)}
            required
          >
            <option value="farmer">Farmer</option>
            <option value="other">Other</option>
          </select>

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Register हो रहा है..." : "Register करें"}
          </button>

          {message && (
            <p className="login-message" role={hasError ? "alert" : "status"}>
              {message}
            </p>
          )}
        </form>

        <p className="login-register">
          पहले से खाता है? <Link to="/login">Login करें</Link>
        </p>

        <Link className="login-home" to="/">
          ← Home पर वापस जाएँ
        </Link>
      </section>
    </main>
  );
}
