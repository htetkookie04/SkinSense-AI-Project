import { useState } from "react";
import { toast } from "react-toastify";
import API from "../services/api";

export default function Analysis() {
  // Store the selected image file
  const [file, setFile] = useState(null);

  // Store the temporary image URL for preview
  const [preview, setPreview] = useState("");

  // Store the uploaded image URL returned by backend
  const [imageUrl, setImageUrl] = useState("");

  // Store selected AI model (M3 is selected by default)
  const [model, setModel] = useState("m3");

  // Track uploading status
  const [loading, setLoading] = useState(false);

  // ==========================================
  // 1. HANDLE IMAGE SELECTION
  // ==========================================

  function handleFile(event) {
    const selected = event.target.files?.[0];

    // Stop if no file is selected
    if (!selected) return;

    // Check whether the selected file is an image
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(selected.type)) {
      toast.warning("Please select a JPG, PNG, or WEBP image.");
      event.target.value = "";
      return;
    }

    // Release previous preview URL
    if (preview) {
      URL.revokeObjectURL(preview);
    }

    // Save selected image
    setFile(selected);

    // Create temporary preview URL
    setPreview(URL.createObjectURL(selected));

    // Clear previous uploaded image URL
    setImageUrl("");

    // Show selection notification
    toast.info("Image selected successfully!");
  }

  // ==========================================
  // 2. REMOVE SELECTED IMAGE
  // ==========================================

  function handleRemoveImage() {
    // Release temporary image URL
    if (preview) {
      URL.revokeObjectURL(preview);
    }

    // Clear image information
    setFile(null);
    setPreview("");
    setImageUrl("");

    // Reset file input
    const fileInput = document.getElementById("skin-image");

    if (fileInput) {
      fileInput.value = "";
    }

    toast.info("Image removed successfully!");
  }

  // ==========================================
  // 3. UPLOAD IMAGE TO BACKEND
  // ==========================================

  async function handleUpload() {
    // Check whether an image is selected
    if (!file) {
      toast.warning("Please choose an image first.");
      return;
    }

    try {
      setLoading(true);

      // Create FormData to send image file
      const formData = new FormData();

      // Field name must match upload.single("image") in Express
      formData.append("image", file);

      // Send image to Express backend
      const response = await API.post("/analysis/upload", formData);

      // Get uploaded image URL from backend
      const uploadedImageUrl = response.data.data.imageUrl;

      if (!uploadedImageUrl) {
        throw new Error("Image URL was not returned by the backend.");
      }

      setImageUrl(uploadedImageUrl);

      // Show success popup
      toast.success("Image uploaded successfully!");
    } catch (error) {
      // Display error details in browser console
      console.error("Upload error:", error);
      console.error("Backend response:", error.response?.data);

      // Show error popup
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Image upload failed. Please try again.",
      );
    } finally {
      // Stop uploading status
      setLoading(false);
    }
  }

  // ==========================================
  // 4. DISPLAY ANALYSIS PAGE
  // ==========================================

  return (
    <main className="container" style={{ paddingTop: 56, maxWidth: 760 }}>
      <h1>Skin Image Analysis</h1>

      <p className="muted">
        Upload a clear skin image to prepare it for AI analysis.
      </p>

      <section className="panel">
        {/* Model selection */}
        <label htmlFor="model-select">
          <strong>Select AI Model</strong>
        </label>

        <select
          id="model-select"
          value={model}
          onChange={(event) => setModel(event.target.value)}
          disabled={loading}
          style={{
            display: "block",
            width: "100%",
            marginTop: 12,
            marginBottom: 24,
            padding: 12,
          }}
        >
          <option value="m1">M1 - SVM</option>
          <option value="m2">M2 - Logistic Regression</option>
          <option value="m3">M3 - EfficientNet-B0 (Recommended)</option>
        </select>

        {/* Image selection */}
        <label htmlFor="skin-image">
          <strong>Choose an image</strong>
        </label>

        <input
          id="skin-image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFile}
          disabled={loading}
          style={{ display: "block", marginTop: 16 }}
        />

        {/* Display selected image preview */}
        {preview && (
          <div
            style={{
              position: "relative",
              display: "inline-block",
              marginTop: 20,
            }}
          >
            {/* Remove image button */}
            <button
              type="button"
              onClick={handleRemoveImage}
              title="Remove image"
              aria-label="Remove selected image"
              disabled={loading}
              style={{
                position: "absolute",
                top: 8,
                right: 8,
                width: 32,
                height: 32,
                border: "none",
                borderRadius: "50%",
                background: "#e53935",
                color: "#fff",
                fontSize: 23,
                lineHeight: 1,
                cursor: loading ? "not-allowed" : "pointer",
                zIndex: 1,
              }}
            >
              ×
            </button>

            <img
              src={preview}
              alt="Selected skin image"
              style={{
                display: "block",
                maxWidth: "100%",
                maxHeight: 360,
                objectFit: "contain",
                borderRadius: 12,
              }}
            />
          </div>
        )}

        {/* Display selected filename */}
        {file && <p className="muted">Selected: {file.name}</p>}

        {/* Upload button */}
        <button
          className="button"
          type="button"
          onClick={handleUpload}
          disabled={loading || !file}
          style={{ marginTop: 12 }}
        >
          {loading ? "Uploading..." : "Upload Image"}
        </button>

        {/* Display uploaded image */}
        {imageUrl && (
          <section style={{ marginTop: 20 }}>
            <h3>Uploaded Image</h3>

            <img
              src={imageUrl}
              alt="Uploaded skin image"
              style={{
                maxWidth: "100%",
                maxHeight: 360,
                objectFit: "contain",
                borderRadius: 12,
              }}
            />

            <p>
              <strong>Image URL:</strong>
            </p>

            <a href={imageUrl} target="_blank" rel="noreferrer">
              View uploaded image
            </a>
          </section>
        )}
      </section>

      {/* Medical disclaimer */}
      <p className="muted" style={{ fontSize: ".9rem", marginTop: 20 }}>
        Educational purposes only. This tool does not provide a medical
        diagnosis.
      </p>
    </main>
  );
}
