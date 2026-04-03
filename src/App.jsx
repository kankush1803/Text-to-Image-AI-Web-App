import React, { useState } from 'react';
import { Sparkles, Image as ImageIcon, Send } from 'lucide-react';
import './index.css';

function App() {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState(null);
  const [error, setError] = useState(null);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setGeneratedImage(null);
    setError(null);

    try {
      const activeKey = import.meta.env.VITE_HF_API_TOKEN || "";
      const requestHeaders = {
        "Content-Type": "application/json",
      };
      if (activeKey) {
        requestHeaders["Authorization"] = `Bearer ${activeKey}`;
      }

      const response = await fetch(
        "https://router.huggingface.co/nscale/v1/images/generations",
        {
          headers: requestHeaders,
          method: "POST",
          body: JSON.stringify({
            response_format: "b64_json",
            prompt: prompt,
            model: "stabilityai/stable-diffusion-xl-base-1.0",
          }),
        }
      );

      if (!response.ok) {
        let errorMsg = 'Failed to generate image. You might be rate limited or the model is loading.';
        try {
          const errorData = await response.json();
          if (errorData.error) errorMsg = errorData.error?.message || errorData.error;
        } catch (e) { } // Fallback to generic message
        throw new Error(errorMsg);
      }

      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const data = await response.json();
        if (data?.data?.[0]?.b64_json) {
          setGeneratedImage(`data:image/jpeg;base64,${data.data[0].b64_json}`);
        } else {
          throw new Error('Unexpected JSON format received from API. Check developer console.');
        }
      } else {
        const blob = await response.blob();
        const imageUrl = URL.createObjectURL(blob);
        setGeneratedImage(imageUrl);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>
          <Sparkles color="#ec4899" size={32} />
          Imaginix
        </h1>
        <p>Transform your imagination into visual reality.</p>
      </header>

      <div className="image-canvas">
        <div className="glow"></div>

        {isGenerating && (
          <div className="loader-container">
            <div className="spinner"></div>
            <p style={{ color: '#fff', fontWeight: 500, letterSpacing: '1px' }}>Synthesizing pixels...</p>
          </div>
        )}

        {generatedImage && !isGenerating && (
          <img
            src={generatedImage}
            alt="Generated artwork"
            className="generated-image"
          />
        )}

        {!generatedImage && !isGenerating && (
          <div className="empty-state">
            <ImageIcon size={48} strokeWidth={1.5} opacity={0.5} />
            <p>Your creation will appear here</p>
          </div>
        )}
      </div>

      <div className="input-section" style={{ width: '100%', maxWidth: '600px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <form className="input-form" onSubmit={handleGenerate} style={{ width: '100%' }}>
          <input
            type="text"
            className="input-field"
            placeholder="Describe what you want to see..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isGenerating}
          />
          <button
            type="submit"
            className="generate-button"
            disabled={isGenerating || !prompt.trim()}
          >
            {isGenerating ? 'Generating...' : 'Generate'}
            {!isGenerating && <Send size={18} />}
          </button>
        </form>
        {error && (
          <p className="error-message" style={{ color: '#ef4444', fontSize: '0.875rem', textAlign: 'center', margin: 0 }}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

export default App;
