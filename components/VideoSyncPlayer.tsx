
import React, { useRef, useEffect } from 'react';

interface VideoSyncPlayerProps {
    videoUrl: string;
    currentTime: number;
    duration: number;
    onTimeUpdate: (time: number) => void;
    onDurationChange: (duration: number) => void;
    takeoffTime?: number;
    landingTime?: number;
}

export const VideoSyncPlayer: React.FC<VideoSyncPlayerProps> = ({ videoUrl, currentTime, duration, onTimeUpdate, onDurationChange, takeoffTime, landingTime }) => {
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.onloadedmetadata = () => {
                onDurationChange(videoRef.current?.duration ?? 0);
            };
        }
    }, [onDurationChange]);

    const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newTime = parseFloat(e.target.value);
        onTimeUpdate(newTime);
        if (videoRef.current) {
            videoRef.current.currentTime = newTime;
        }
    };
    
    const takeoffPercent = takeoffTime && duration > 0 ? (takeoffTime / duration) * 100 : null;
    const landingPercent = landingTime && duration > 0 ? (landingTime / duration) * 100 : null;

    return (
        <div className="w-full bg-black rounded-lg overflow-hidden shadow-2xl border border-gray-700">
            <video
                ref={videoRef}
                src={videoUrl}
                className="w-full aspect-video"
                onTimeUpdate={() => onTimeUpdate(videoRef.current?.currentTime ?? 0)}
                controls
            />
            <div className="p-4 bg-gray-800/50">
                <div className="relative">
                     {takeoffPercent !== null && (
                         <div className="absolute h-full" style={{ left: `${takeoffPercent}%` }}>
                             <div className="w-1 h-3 -translate-y-1 bg-green-400 rounded-full" title={`Takeoff: ${takeoffTime?.toFixed(2)}s`}></div>
                         </div>
                     )}
                     {landingPercent !== null && (
                         <div className="absolute h-full" style={{ left: `${landingPercent}%` }}>
                             <div className="w-1 h-3 -translate-y-1 bg-red-400 rounded-full" title={`Landing: ${landingTime?.toFixed(2)}s`}></div>
                         </div>
                     )}
                    <input
                        type="range"
                        min="0"
                        max={duration || 1}
                        step="0.01"
                        value={currentTime}
                        onChange={handleSliderChange}
                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:bg-cyan-500 [&::-moz-range-thumb]:bg-cyan-500"
                    />
                </div>
                 <div className="text-white text-xs text-center mt-2 font-mono">
                    {currentTime.toFixed(2)}s / {duration.toFixed(2)}s
                </div>
            </div>
        </div>
    );
};
