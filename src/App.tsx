import { useState } from "react";
import GeneratePage from "./pages/GeneratePage";
import SettingsPage from "./pages/SettingsPage";
import { useGenerate } from "./hooks/useGenerate";
import "./styles/global.css";

type Page = "generate" | "settings";

export default function App() {
  const [page, setPage] = useState<Page>("generate");
  const gen = useGenerate();

  return (
    <div className="app">
      <nav className="nav">
        <span className="nav-brand">lovart</span>
        <div className="nav-links">
          <button
            className={`nav-link ${page === "generate" ? "active" : ""}`}
            onClick={() => setPage("generate")}
          >Generate</button>
          <button
            className={`nav-link ${page === "settings" ? "active" : ""}`}
            onClick={() => setPage("settings")}
          >Settings</button>
        </div>
      </nav>

      <div className="main">
        {page === "generate" ? (
          <GeneratePage
            state={gen.state}
            elapsed={gen.elapsed}
            statusText={gen.statusText}
            artifacts={gen.artifacts}
            resultText={gen.resultText}
            error={gen.error}
            onGenerate={gen.generate}
            onConfirm={gen.confirm}
          />
        ) : (
          <SettingsPage onBack={() => setPage("generate")} />
        )}
      </div>

      <div className="status-bar">
        <span>mode: fast</span>
        <span>v0.1.0</span>
      </div>
    </div>
  );
}
