import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleMap, MarkerF, useJsApiLoader } from "@react-google-maps/api";
import "./ProductPages.css";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");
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
const UTTAR_PRADESH_CROPS = [
  "गेहूं",
  "धान",
  "मक्का",
  "ज्वार",
  "बाजरा",
  "जौ",
  "चना",
  "अरहर",
  "मसूर",
  "मूंग",
  "उड़द",
  "मटर",
  "राजमा",
  "लोबिया",
  "सरसों",
  "तिल",
  "मूंगफली",
  "सूरजमुखी",
  "अलसी",
  "गन्ना",
  "आलू",
  "टमाटर",
  "प्याज",
  "लहसुन",
  "बैंगन",
  "फूलगोभी",
  "पत्तागोभी",
  "हरी मिर्च",
  "शिमला मिर्च",
  "भिंडी",
  "लौकी",
  "तोरई",
  "करेला",
  "कद्दू",
  "खीरा",
  "पालक",
  "मेथी",
  "धनिया",
  "गाजर",
  "मूली",
  "शलजम",
  "चुकंदर",
  "शकरकंद",
  "अरबी",
  "अदरक",
  "हल्दी",
  "तरबूज",
  "खरबूजा",
  "ककड़ी",
  "परवल",
  "सहजन",
  "कचरी",
  "कुल्थी",
  "कुसुम",
  "कुसुम्भ",
  "तंबाकू",
  "कपास",
  "जूट",
  "नील",
  "आम",
  "अमरूद",
  "लीची",
  "केला",
  "पपीता",
  "आंवला",
  "नींबू",
  "संतरा",
  "अनार",
  "कटहल",
  "बेर",
  "जामुन",
  "अंगूर",
  "स्ट्रॉबेरी",
];

export default function ProductUpload() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    price: "",
    quantity: "",
    location: "",
    description: "",
  });
  const [error, setError] = useState("");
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

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((currentForm) => ({ ...currentForm, [name]: value }));
  };

  const updateAddressFromCoordinates = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=hi,en`
      );
      if (!response.ok) throw new Error("Reverse geocoding failed");

      const result = await response.json();
      if (result.display_name) {
        setForm((currentForm) => ({
          ...currentForm,
          location: result.display_name,
        }));
      }
    } catch {
      // Coordinates remain usable even if reverse address lookup fails.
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
        setLocationStatus(
          `Location detected · Accuracy लगभग ${Math.round(accuracy)} मीटर`
        );
        await updateAddressFromCoordinates(lat, lng);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setLocationStatus("Location permission allow करें।");
        } else if (error.code === error.TIMEOUT) {
          setLocationStatus("बाहर खुले क्षेत्र में फिर कोशिश करें।");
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
    updateAddressFromCoordinates(lat, lng);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (latitude === null || longitude === null) {
      setError("Product upload करने से पहले सटीक location detect करें या map पर pin चुनें।");
      return;
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("access_token");
      if (!token) {
        throw new Error("Product upload करने से पहले login करें।");
      }

      const response = await fetch(`${API_BASE_URL}/api/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: form.name.trim(),
          price: Number(form.price),
          quantity: Number(form.quantity),
          location: form.location.trim(),
          description: form.description.trim(),
          latitude,
          longitude,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        const detail = typeof result.detail === "string" ? result.detail : "Product upload failed.";
        throw new Error(detail);
      }

      navigate("/products", { state: { notice: "Product successfully uploaded." } });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Product upload request पूरी नहीं हो सकी। Backend connection जाँचें।"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="product-page">
      <header className="product-page-header">
        <div>
          <Link className="product-brand" to="/">UpajInfo</Link>
          <h1>Upload Product</h1>
          <p>अपनी फसल की जानकारी खरीदारों के साथ साझा करें।</p>
        </div>
        <Link className="product-secondary-button" to="/products">
          Your Products
        </Link>
      </header>

      <form className="product-form" onSubmit={handleSubmit}>
        <label htmlFor="product-name">Product name</label>
        <input
          id="product-name"
          name="name"
          type="text"
          list="uttar-pradesh-crops"
          placeholder="फसल चुनें या अपना नाम लिखें"
          value={form.name}
          onChange={handleChange}
          required
        />
        <datalist id="uttar-pradesh-crops">
          {UTTAR_PRADESH_CROPS.map((crop) => (
            <option key={crop} value={crop} />
          ))}
        </datalist>
        <small className="product-field-help">
          सूची से फसल चुनें या सूची में न होने पर उसका नाम लिखें।
        </small>

        <div className="product-form-row">
          <div>
            <label htmlFor="product-price">Price (₹ per kg)</label>
            <input
              id="product-price"
              name="price"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="20"
              value={form.price}
              onChange={handleChange}
              required
            />
          </div>
          <div>
            <label htmlFor="product-quantity">Quantity (kg)</label>
            <input
              id="product-quantity"
              name="quantity"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="100"
              value={form.quantity}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <label htmlFor="product-location">Location</label>
        <input
          id="product-location"
          name="location"
          type="text"
          placeholder="गाँव, शहर या मंडी"
          value={form.location}
          onChange={handleChange}
          required
        />

        <button
          className="product-secondary-button"
          type="button"
          onClick={detectLocation}
        >
          Detect My Current Location
        </button>

        {locationStatus && <p role="status">{locationStatus}</p>}

        {loadError && (
          <p className="product-error" role="alert">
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

        <label htmlFor="product-description">Description (optional)</label>
        <textarea
          id="product-description"
          name="description"
          rows="4"
          placeholder="फसल की गुणवत्ता या उपलब्धता के बारे में लिखें"
          value={form.description}
          onChange={handleChange}
        />

        {error && <p className="product-error" role="alert">{error}</p>}
        <button className="product-primary-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Uploading..." : "Upload Product"}
        </button>
      </form>
    </main>
  );
}
