import { Route, Routes } from "react-router-dom";
import "./App.css";

import HomePage from "./pages/HomePage";
import ChatPage from "./pages/ChatPage";
import { SocketProvider } from "./app/SocketProvider";

function App() {
  return (
    <div className="App">
      <SocketProvider>
        <Routes>
          <Route path="/" element={<HomePage />} exact />
          <Route path="/chats" element={<ChatPage />} />
        </Routes>
      </SocketProvider>
    </div>
  );
}

export default App;
