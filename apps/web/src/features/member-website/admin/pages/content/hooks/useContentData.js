import { loadEntries } from "../content-api.js";
import { listMedia } from "../../../lib/media.js";
import { useCallback } from "react";
import { showToast } from "../../../../components/toast.js";
export default function useContentData({
  isMounted,
  entriesUrl,
  setLoading,
  setError,
  setRows,
  setMedia,
}) {
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [entries, assets] = await Promise.all([
        loadEntries(entriesUrl),
        listMedia(),
      ]);
      if (isMounted()) {
        setRows(entries);
        setMedia(assets);
      }
    } catch (failure) {
      if (isMounted()) {
        setError(failure.message);
        showToast({
          type: "error",
          title: "Content data could not be loaded",
          message: failure.message,
        });
      }
    } finally {
      if (isMounted()) setLoading(false);
    }
  }, [entriesUrl, isMounted, setLoading, setError, setRows, setMedia]);
  return load;
}
