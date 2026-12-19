import { Route, Routes } from "react-router-dom";
import LandingPage from "../pages/LandingPage";
import "../pages/LandingPage.css";
import AdminDashboard from "../pages/AdminDashboard";
import Login from "../pages/Login";
import ProductUpload from "../pages/ProductUpload";
import Register from "../pages/Register";
import YourProducts from "../pages/YourProducts";
import Chatlist from "../pages/Chatlist";
import ChatWindow from "../pages/ChatWindow";
import Appinfo from "../pages/Appinfo";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/chats"
        element={<Chatlist />}
      />
       <Route
    path="/new-chat/:userId"
    element={<ChatWindow />}
  />

  <Route
    path="/chat/:chatId"
    element={<ChatWindow />}
  />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/products" element={<YourProducts />} />
      <Route path="/products/new" element={<ProductUpload />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/about" element={<Appinfo />} />
    </Routes>
  );
}