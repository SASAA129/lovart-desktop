import { useState, useEffect } from "react";
import { saveCredentials, loadCredentials, getBillingMode, setBillingMode } from "../lib/commands";

export function useSettings() {
  const [ak, setAk] = useState("");
  const [sk, setSk] = useState("");
  const [projectId, setProjectId] = useState("");
  const [mode, setMode] = useState("fast");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const creds = await loadCredentials();
        setAk(creds.access_key);
        setSk(creds.secret_key);
        setProjectId(creds.project_id ?? "");
        const m = await getBillingMode();
        setMode(m);
        setLoaded(true);
      } catch {
        setLoaded(true);
      }
    })();
  }, []);

  const save = async () => {
    await saveCredentials(ak, sk, projectId);
    await setBillingMode(mode);
  };

  return { ak, setAk, sk, setSk, projectId, setProjectId, mode, setMode, loaded, save };
}
