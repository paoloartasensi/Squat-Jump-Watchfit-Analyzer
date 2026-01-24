
import React, { useState, useCallback, useMemo } from 'react';
import { FileUpload } from './components/FileUpload';
import { SummaryCard } from './components/SummaryCard';
import { PerformanceChart } from './components/PerformanceChart';
import { VideoSyncPlayer } from './components/VideoSyncPlayer';
import { AiAnalysis } from './components/AiAnalysis';
import { SyncControls } from './components/SyncControls';
import { analyzeJumpData, generateSummaryFromRawData } from './services/geminiService';
import { SummaryData, ChartDataPoint, Marker } from './types';

const CsvIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 0 1-1.125-1.125v-1.5c0-.621.504-1.125 1.125-1.125H20.625c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-17.25 0h17.25m-17.25 0H3.375m0 0c-1.843 0-3.375-1.49-3.375-3.375V5.625c0-1.844 1.522-3.375 3.375-3.375h5.25c1.026 0 1.945.44 2.625 1.125l3.375 3.375c.68.68 1.125 1.6 1.125 2.625v3.375c0 1.844-1.522 3.375-3.375 3.375h-5.25z" />
  </svg>
);

const VideoIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9A2.25 2.25 0 0 0 13.5 5.25h-9a2.25 2.25 0 0 0-2.25 2.25v9A2.25 2.25 0 0 0 4.5 18.75z" />
  </svg>
);


const App: React.FC = () => {
  const [summaryData, setSummaryData] = useState<SummaryData | null>(null);
  const [originalChartData, setOriginalChartData] = useState<ChartDataPoint[] | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [isSummaryAiGenerated, setIsSummaryAiGenerated] = useState(false);
  const [markers, setMarkers] = useState<Marker[] | null>(null);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResponse, setAiResponse] = useState('');
  
  const [timeOffset, setTimeOffset] = useState(0);

  const displayChartData = useMemo(() => {
    if (!originalChartData) return null;
    return originalChartData.map(point => ({
      ...point,
      time: point.time + timeOffset
    }));
  }, [originalChartData, timeOffset]);

  const displayMarkers = useMemo(() => {
    if (!markers) return null;
    return markers.map(marker => ({
      ...marker,
      time: marker.time + timeOffset
    }));
  }, [markers, timeOffset]);


  const fullReset = () => {
    setSummaryData(null);
    setOriginalChartData(null);
    setVideoUrl(null);
    setError('');
    setStatusMessage('');
    setIsLoading(false);
    setCurrentTime(0);
    setDuration(0);
    setIsAnalyzing(false);
    setAiResponse('');
    setIsSummaryAiGenerated(false);
    setTimeOffset(0);
    setMarkers(null);
  };

  const handleCsvFile = useCallback(async (file: File) => {
    setIsLoading(true);
    setError('');
    setStatusMessage('');
    setSummaryData(null);
    setOriginalChartData(null);
    setIsSummaryAiGenerated(false);
    setMarkers(null);

    try {
      const fileContent = await file.text();
      const lines = fileContent.split('\n');
      
      const newSummaryData: SummaryData = {};
      const newChartData: ChartDataPoint[] = [];
      const newMarkers: Marker[] = [];

      const cleanAndParseFloat = (value: string | undefined): number => {
        if (!value) return 0;
        const cleanedValue = value.trim().replace(/(\.\d+)\..*/, '$1');
        const num = parseFloat(cleanedValue);
        return isNaN(num) ? 0 : num;
      };

      // Function to parse timestamp to seconds with high precision
      const parseTimestampToSeconds = (timestamp: string): number => {
        // Expected ISO format: YYYY-MM-DDTHH:mm:ss.SSSSSS
        const parts = timestamp.split('T');
        if (parts.length < 2) return 0;
        const timePart = parts[1]; // HH:mm:ss.SSSSSS
        const [h, m, s] = timePart.split(':');
        return parseFloat(h) * 3600 + parseFloat(m) * 60 + parseFloat(s);
      };

      // Check for simple CSV format (timestamp,ax,ay,az,magnitude...)
      const simpleHeaderLineIndex = lines.findIndex(l => l.trim().startsWith('timestamp,ax,ay,az,magnitude'));

      if (simpleHeaderLineIndex !== -1) {
        // Simple CSV Parsing
        let startTime = -1;
        for (let i = simpleHeaderLineIndex + 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;
            const parts = line.split(',');
            if (parts.length >= 5) {
                // simple format: timestamp,ax,ay,az,magnitude,pitch,roll
                const timestampStr = parts[0];
                const ax = parseFloat(parts[1]);
                const ay = parseFloat(parts[2]);
                const az = parseFloat(parts[3]);
                const magnitude = parseFloat(parts[4]);

                const preciseTime = parseTimestampToSeconds(timestampStr);

                if (startTime === -1) {
                    startTime = preciseTime;
                }

                newChartData.push({
                    time: preciseTime - startTime,
                    magnitude: magnitude,
                    accX: ax,
                    accY: ay,
                    accZ: az,
                });
            }
        }
      } else {
        // Complex CSV Parsing (Existing Logic)
        let currentSection: 'markers' | 'metrics' | 'raw_data' | null = null;
        let rawDataHeaderFound = false;
        let accIsInG = false;

        for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line) continue; 

            if (line.startsWith('=== SQUAT JUMP TEST - MARKERS ===')) {
                currentSection = 'markers';
                continue;
            } else if (line.startsWith('=== METRICHE ===')) {
                currentSection = 'metrics';
                continue;
            } else if (line.startsWith('=== RAW DATA ===')) {
                currentSection = 'raw_data';
                rawDataHeaderFound = false;
                continue;
            }

            if (!currentSection) continue;

            switch (currentSection) {
                case 'markers': {
                    const parts = line.split(',');
                    if (parts.length >= 3 && parts[0].trim().toLowerCase() !== 'marker') {
                        const markerName = parts[0].trim();
                        const markerIndex = parts[1].trim();
                        const markerTime = cleanAndParseFloat(parts[2]);

                        newMarkers.push({ name: markerName, time: markerTime });

                        if (markerName.toLowerCase() === 'takeoff') {
                            newSummaryData['Takeoff Index'] = markerIndex;
                        } else if (markerName.toLowerCase() === 'landing') {
                            newSummaryData['Landing Index'] = markerIndex;
                        }
                    }
                    break;
                }
                case 'metrics': {
                    const parts = line.split(',');
                    if (parts.length >= 2) {
                        const key = parts[0].trim();
                        const value = parts[1].trim();
                        if (key && value) {
                            newSummaryData[key] = value;
                        }
                    }
                    break;
                }
                case 'raw_data': {
                    if (!rawDataHeaderFound) {
                        if (line.toLowerCase().startsWith('index,timestamp_ms')) {
                            rawDataHeaderFound = true;
                            accIsInG = line.toLowerCase().includes('_g');
                        }
                        continue; 
                    }

                    const values = line.split(',');
                    if (values.length >= 7) {
                        const magnitude = cleanAndParseFloat(values[6]);
                        const accX = cleanAndParseFloat(values[3]);
                        const accY = cleanAndParseFloat(values[4]);
                        const accZ = cleanAndParseFloat(values[5]);
                        
                        newChartData.push({
                            time: cleanAndParseFloat(values[2]),
                            magnitude: accIsInG ? magnitude : magnitude / 1000,
                            accX: accIsInG ? accX : accX / 1000,
                            accY: accIsInG ? accY : accY / 1000,
                            accZ: accIsInG ? accZ : accZ / 1000,
                        });
                    }
                    break;
                }
            }
        }
      }
      
      setMarkers(newMarkers);

      if (newChartData.length === 0) {
        throw new Error("Could not parse data from the CSV file. Format may be incorrect.");
      }
      
      // Check if metrics were parsed. If not, trigger AI analysis.
      if (!newSummaryData['Flight Time (s)']) {
        setStatusMessage("Analyzing raw data with AI to determine metrics...");
        try {
            const generatedSummary = await generateSummaryFromRawData(newChartData);
            setSummaryData({ ...generatedSummary, ...newSummaryData });
            setIsSummaryAiGenerated(true);
        } catch (aiError) {
            console.error("AI Generation failed", aiError);
            setError("Could not automatically determine jump phases from the data. Please ensure the data contains a valid squat jump.");
            setSummaryData(newSummaryData); // Set whatever we found
        }
      } else {
        setSummaryData(newSummaryData);
      }
      
      setOriginalChartData(newChartData);

    } catch (err) {
      setStatusMessage('');
      setError(err instanceof Error ? err.message : "An unknown error occurred while parsing the CSV.");
      setSummaryData(null);
      setOriginalChartData(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleVideoFile = useCallback((file: File) => {
    setVideoUrl(URL.createObjectURL(file));
  }, []);

  const handleAnalyze = async () => {
    if (!summaryData) return;
    setIsAnalyzing(true);
    setAiResponse('');
    const response = await analyzeJumpData(summaryData);
    setAiResponse(response);
    setIsAnalyzing(false);
  };
  
  const takeoffIndex = summaryData && summaryData['Takeoff Index'] ? parseInt(summaryData['Takeoff Index'], 10) : NaN;
  const landingIndex = summaryData && summaryData['Landing Index'] ? parseInt(summaryData['Landing Index'], 10) : NaN;

  const takeoffTime = displayChartData && !isNaN(takeoffIndex) && displayChartData[takeoffIndex] ? displayChartData[takeoffIndex].time : undefined;
  const landingTime = displayChartData && !isNaN(landingIndex) && displayChartData[landingIndex] ? displayChartData[landingIndex].time : undefined;


  const renderDashboard = () => (
    <div className="p-4 md:p-8 space-y-6">
       <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-white">Performance Dashboard</h1>
        <button
          onClick={fullReset}
          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-500 transition-colors"
        >
          Load New Data
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {videoUrl ? (
            <VideoSyncPlayer 
              videoUrl={videoUrl} 
              currentTime={currentTime}
              duration={duration}
              onTimeUpdate={setCurrentTime}
              onDurationChange={setDuration}
              takeoffTime={takeoffTime}
              landingTime={landingTime}
            />
          ) : <div className="aspect-video bg-gray-800 flex items-center justify-center text-gray-400 rounded-lg">Video not loaded</div>}
          
          {displayChartData ? (
            <div>
              <PerformanceChart data={displayChartData} currentTime={currentTime} markers={displayMarkers} />
              <SyncControls offset={timeOffset} onOffsetChange={setTimeOffset} />
            </div>
          ) : <div className="h-80 bg-gray-800 flex items-center justify-center text-gray-400 rounded-lg">Chart data not loaded</div>}
        </div>
        <div className="lg:col-span-1 space-y-6">
          {summaryData ? (
            <SummaryCard data={summaryData} isAiGenerated={isSummaryAiGenerated} />
          ) : <div className="h-48 bg-gray-800 flex items-center justify-center text-gray-400 rounded-lg">Summary data not loaded</div>}
          <AiAnalysis onAnalyze={handleAnalyze} isAnalyzing={isAnalyzing} aiResponse={aiResponse} />
        </div>
      </div>
    </div>
  );

  const renderUploadScreen = () => (
    <div className="flex flex-col items-center justify-center min-h-screen text-white p-4">
      <div className="text-center mb-8">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-600">
          Squat Jump Performance Analyzer
        </h1>
        <p className="text-lg text-gray-400">Upload your test data to begin the analysis.</p>
      </div>
      <div className="w-full max-w-md bg-gray-800 p-8 rounded-xl shadow-2xl border border-gray-700">
        <div className="space-y-6">
          <FileUpload
            id="csv-upload"
            label={originalChartData ? "CSV Loaded & Analyzed" : "Upload Test Data (CSV)"}
            accept=".csv"
            onFileSelect={handleCsvFile}
            Icon={CsvIcon}
            disabled={!!originalChartData}
          />
          <FileUpload
            id="video-upload"
            label={videoUrl ? "Video Loaded" : "Upload Jump Video"}
            accept="video/*"
            onFileSelect={handleVideoFile}
            Icon={VideoIcon}
            disabled={!!videoUrl}
          />
        </div>
        <div className="mt-6 text-center h-12 flex items-center justify-center">
            {isLoading && (
              <div className="flex items-center justify-center gap-3 text-cyan-400">
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>{statusMessage || 'Processing CSV data...'}</span>
              </div>
            )}
            {error && !isLoading && (
                <p className="text-amber-400 bg-amber-900/50 p-3 rounded-md w-full">{error}</p>
            )}
            {!isLoading && !error && originalChartData && !videoUrl && (
                <p className="text-gray-300">CSV data loaded. Please upload the video to proceed.</p>
            )}
            {!isLoading && !error && !originalChartData && videoUrl && (
                <p className="text-gray-300">Video loaded. Please upload the CSV data to proceed.</p>
            )}
        </div>
      </div>
    </div>
  );

  return (
    <main className="bg-gray-900 min-h-screen">
      {summaryData && originalChartData && videoUrl ? renderDashboard() : renderUploadScreen()}
    </main>
  );
};

export default App;
