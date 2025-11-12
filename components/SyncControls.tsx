import React from 'react';

interface SyncControlsProps {
  offset: number;
  onOffsetChange: (newOffset: number) => void;
}

const SyncIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 11.667 0l3.181-3.183m-4.991-2.695v-4.992m0 0h-4.992m4.992 0-3.181-3.183a8.25 8.25 0 0 0-11.667 0L2.985 7.644z" />
  </svg>
);


export const SyncControls: React.FC<SyncControlsProps> = ({ offset, onOffsetChange }) => {
  const step = 0.01;

  const handleManualChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value);
    if (!isNaN(value)) {
      onOffsetChange(value);
    }
  };

  const adjustOffset = (amount: number) => {
    onOffsetChange(parseFloat((offset + amount).toFixed(4)));
  };

  const resetOffset = () => {
    onOffsetChange(0);
  };

  return (
    <div className="bg-gray-800 p-3 rounded-lg shadow-lg flex items-center justify-between gap-4 mt-[-24px] relative z-10 mx-auto w-[calc(100%-2rem)]">
      <div className="flex items-center gap-2">
         <SyncIcon className="w-5 h-5 text-cyan-400" />
        <label htmlFor="sync-offset" className="text-sm font-medium text-white">
          Data Sync Offset (s)
        </label>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={() => adjustOffset(-step * 10)} className="px-2 py-1 bg-gray-700 text-white rounded hover:bg-gray-600 transition-colors">-0.1s</button>
        <button onClick={() => adjustOffset(-step)} className="px-2 py-1 bg-gray-700 text-white rounded hover:bg-gray-600 transition-colors">-0.01s</button>
        <input
          id="sync-offset"
          type="number"
          value={offset.toFixed(4)}
          onChange={handleManualChange}
          step={step}
          className="w-24 bg-gray-900 text-white text-center rounded-md border border-gray-600 focus:ring-cyan-500 focus:border-cyan-500"
        />
        <button onClick={() => adjustOffset(step)} className="px-2 py-1 bg-gray-700 text-white rounded hover:bg-gray-600 transition-colors">+0.01s</button>
        <button onClick={() => adjustOffset(step * 10)} className="px-2 py-1 bg-gray-700 text-white rounded hover:bg-gray-600 transition-colors">+0.1s</button>
        <button onClick={resetOffset} className="px-3 py-1 bg-cyan-600 text-white rounded hover:bg-cyan-500 transition-colors font-semibold">Reset</button>
      </div>
    </div>
  );
};
