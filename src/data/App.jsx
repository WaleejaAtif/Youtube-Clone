
import { BrowserRouter, Routes, Route } from "react-router-dom";
import HomePage from "../pages/HomePage.jsx";
import Login from "../pages/Login.jsx";
import Register from "../pages/Register.jsx";
import Chatbot from "../components/Chatbot.jsx";
import WatchPage from "../pages/WatchPage.jsx";
import SearchPage from "../pages/SearchPage.jsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/watch/:id" element={<WatchPage />} />
      </Routes>

      <Chatbot />
    </BrowserRouter>
  );
}

export default App;
