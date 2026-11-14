import { useCallback, useEffect, useRef, useState } from "react";
import { uploadMedia } from "../lib/media-upload.js";

export default function useMediaUpload() {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const mounted = useRef(false);
  const running = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const upload = useCallback(async (input) => {
    if (running.current) return null;
    running.current = true;
    setUploading(true);
    setError("");
    try {
      const asset = await uploadMedia(input);
      return mounted.current ? asset : null;
    } catch (failure) {
      if (!mounted.current) return null;
      setError(failure.message);
      throw failure;
    } finally {
      running.current = false;
      if (mounted.current) setUploading(false);
    }
  }, []);
  return { upload, uploading, error };
}
