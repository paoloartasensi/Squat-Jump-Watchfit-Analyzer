
import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { ChartDataPoint, Marker } from '../types';

interface PerformanceChartProps {
  data: ChartDataPoint[];
  currentTime: number;
  markers?: Marker[] | null;
}

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="p-2 bg-gray-800 border border-gray-600 rounded-md shadow-lg text-sm">
        <p className="label text-white">{`Time : ${label.toFixed(3)}s`}</p>
        <p className="intro text-cyan-400">{`Magnitude : ${payload.find((p: any) => p.dataKey === 'magnitude')?.value?.toFixed(3) ?? 'N/A'} g`}</p>
        <p className="text-red-400">{`AccX : ${payload[0].payload.accX.toFixed(3)} g`}</p>
        <p className="text-green-400">{`AccY : ${payload[0].payload.accY.toFixed(3)} g`}</p>
        <p className="text-blue-400">{`AccZ : ${payload[0].payload.accZ.toFixed(3)} g`}</p>
      </div>
    );
  }
  return null;
};

export const PerformanceChart: React.FC<PerformanceChartProps> = ({ data, currentTime, markers }) => {
  return (
    <div className="w-full h-80 bg-gray-800 p-4 rounded-lg shadow-lg">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#4B5563" />
          <XAxis 
            dataKey="time" 
            type="number" 
            domain={['dataMin', 'dataMax']}
            stroke="#9CA3AF"
            tickFormatter={(tick) => `${tick.toFixed(1)}s`}
          />
          <YAxis stroke="#9CA3AF" label={{ value: 'Acceleration (g)', angle: -90, position: 'insideLeft', fill: '#9CA3AF', dy: 40 }}/>
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ color: '#E5E7EB', paddingTop: '10px' }} verticalAlign="top" align="right" />
          <Line type="monotone" dataKey="accX" stroke="#EF4444" strokeWidth={1} dot={false} name="Acc X" />
          <Line type="monotone" dataKey="accY" stroke="#10B981" strokeWidth={1} dot={false} name="Acc Y" />
          <Line type="monotone" dataKey="accZ" stroke="#3B82F6" strokeWidth={1} dot={false} name="Acc Z" />
          <Line type="monotone" dataKey="magnitude" stroke="#22D3EE" strokeWidth={2} dot={false} activeDot={{ r: 8 }} name="Resultant" />
           <ReferenceLine x={currentTime} stroke="#A78BFA" strokeWidth={2} ifOverflow="extendDomain" label={{ value: 'Player', position: 'insideTop', fill: '#A78BFA' }}/>
           {markers && markers.map((marker, index) => (
            <ReferenceLine
              key={marker.name}
              x={marker.time}
              stroke="#FBBF24" // amber-400
              strokeDasharray="4 4"
              ifOverflow="extendDomain"
              label={{
                value: marker.name,
                position: 'top',
                fill: '#FBBF24',
                fontSize: 12,
                fontWeight: 'bold',
                dy: index % 2 === 0 ? -15 : 5, // Stagger labels vertically
              }}
            />
           ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
