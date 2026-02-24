import React from 'react';

const Loading = ({ message = 'Loading...' }) => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="flex justify-center mb-4">
          <div className="spinner h-12 w-12 border-4"></div>
        </div>
        <p className="text-gray-600">{message}</p>
      </div>
    </div>
  );
};

export default Loading;

