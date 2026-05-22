import { useState } from "react";
import { useSettings } from "../hooks/useSettings";

export default function SettingsPage(_props: { onBack: () => void }) {
  const { ak, setAk, sk, setSk, projectId, setProjectId, mode, setMode, save } = useSettings();
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const handleSave = async () => {
    try {
      setErr("");
      await save();
      setMsg("Saved.");
      setTimeout(() => setMsg(""), 2000);
    } catch (e: any) {
      setErr(e.toString());
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-section">
        <h3>Credentials</h3>
        <div className="input-group">
          <label>Access Key</label>
          <input type="text" value={ak} onChange={(e) => setAk(e.target.value)} placeholder="ak_xxx" />
        </div>
        <div className="input-group">
          <label>Secret Key</label>
          <input type="password" value={sk} onChange={(e) => setSk(e.target.value)} placeholder="sk_xxx" />
        </div>
        <div className="input-group">
          <label>Project ID</label>
          <input type="text" value={projectId} onChange={(e) => setProjectId(e.target.value)} placeholder="From Lovart settings" />
        </div>
      </div>

      <div className="settings-section">
        <h3>Billing Mode</h3>
        <div className="radio-group">
          <label>
            <input type="radio" name="mode" checked={mode === "fast"} onChange={() => setMode("fast")} />
            Fast (credits, no queue)
          </label>
          <label>
            <input type="radio" name="mode" checked={mode === "unlimited"} onChange={() => setMode("unlimited")} />
            Unlimited (free, may queue)
          </label>
        </div>
      </div>

      <button className="btn btn-primary" onClick={handleSave}>Verify & Save</button>
      {msg && <p className="saved-msg">{msg}</p>}
      {err && <p className="error-msg">{err}</p>}
    </div>
  );
}
