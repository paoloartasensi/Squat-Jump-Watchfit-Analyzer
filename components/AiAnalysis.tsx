
import React from 'react';

interface AiAnalysisProps {
  onAnalyze: () => void;
  isAnalyzing: boolean;
  aiResponse: string;
}

const SparklesIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456Z" />
    </svg>
);

const LoadingSpinner: React.FC = () => (
  <div className="flex items-center justify-center space-x-2">
    <div className="w-4 h-4 rounded-full animate-pulse bg-cyan-400"></div>
    <div className="w-4 h-4 rounded-full animate-pulse bg-cyan-400" style={{ animationDelay: '0.2s' }}></div>
    <div className="w-4 h-4 rounded-full animate-pulse bg-cyan-400" style={{ animationDelay: '0.4s' }}></div>
    <span className="text-gray-300">Analyzing...</span>
  </div>
);

export const AiAnalysis: React.FC<AiAnalysisProps> = ({ onAnalyze, isAnalyzing, aiResponse }) => {
  return (
    <div className="bg-gray-800 p-4 rounded-lg shadow-lg h-full flex flex-col">
      <h3 className="text-xl font-bold text-white mb-4 border-b border-gray-700 pb-2">AI Performance Analysis</h3>
      <div className="flex-grow min-h-[200px] prose prose-invert prose-sm max-w-none prose-p:text-gray-300 prose-headings:text-cyan-400 prose-strong:text-white bg-gray-900/50 rounded-md p-3 overflow-y-auto">
        {aiResponse ? (
          <div dangerouslySetInnerHTML={{ __html: aiResponse.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br />') }} />
        ) : (
          <p className="text-gray-400">Click the button below to get an AI-powered analysis of the jump metrics.</p>
        )}
      </div>
      <div className="mt-4">
        <button
          onClick={onAnalyze}
          disabled={isAnalyzing}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-cyan-600 text-white font-semibold rounded-lg hover:bg-cyan-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-cyan-500 transition-all duration-200 disabled:bg-cyan-800 disabled:cursor-wait"
        >
          {isAnalyzing ? <LoadingSpinner /> : <><SparklesIcon className="w-5 h-5" /> Get AI Analysis</>}
        </button>
      </div>
    </div>
  );
};
