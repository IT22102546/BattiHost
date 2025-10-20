import { useEffect, useState } from 'react';
import { FaCompress, FaExpand } from 'react-icons/fa';

export default function FullscreenWrapper({ children }) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error("Error toggling fullscreen:", err);
    }
  };

  return (
    <div className={`relative ${isFullscreen ? 'fixed inset-0 bg-black' : 'min-h-screen'}`}>
      {/* Main content container */}
      <div className={isFullscreen ? 'h-screen overflow-y-auto' : ''}>
        {/* Content wrapper with proper height */}
        <div className={isFullscreen ? 'min-h-full' : ''}>
          {children}
        </div>
      </div>
      
      {/* Fullscreen toggle button */}
      <button
        onClick={toggleFullscreen}
        className="fixed bottom-4 right-4 p-3 bg-gray-800 text-white rounded-full shadow-lg hover:bg-gray-700 z-50 transition-all"
        aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
      >
        {isFullscreen ? <FaCompress size={20} /> : <FaExpand size={20} />}
      </button>
    </div>
  );
}