import { loadEntries } from "../settings-api.js";
import { useCallback } from "react";
import { showToast } from "../../../../components/toast.js";
export default function useSettingsData({
  isMounted,
  entriesUrl,
  setLoading,
  setError,
  setRows,
}) {
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const entries = await loadEntries(entriesUrl);
      if (isMounted()) {
        setRows(entries);
      }
    } catch (failure) {
      if (isMounted()) {
        setError(failure.message);
        showToast({
          type: "error",
          title: "Settings data could not be loaded",
          message: failure.message,
        });
      }
    } finally {
      if (isMounted()) setLoading(false);
    }
  }, [entriesUrl, isMounted, setLoading, setError, setRows]);

  return load;
}
