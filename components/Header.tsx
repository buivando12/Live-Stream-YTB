import React from 'react';

interface HeaderProps {
    currentView: 'streams' | 'media';
    setView: (view: 'streams' | 'media') => void;
}

const Header: React.FC<HeaderProps> = ({ currentView, setView }) => {
    const navButtonClasses = "px-4 py-2 text-sm font-medium rounded-md transition-colors";
    const activeClasses = "bg-blue-600 text-white";
    const inactiveClasses = "bg-gray-700 hover:bg-gray-600 text-gray-300";

    return (
        <header className="bg-gray-800 shadow-md flex-shrink-0">
            <div className="max-w-full mx-auto py-3 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                     <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.636 5.636a9 9 0 0112.728 0M18.364 18.364A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"></path></svg>
                     <h1 className="text-xl font-bold text-white hidden sm:block">
                        VPS Streamer
                     </h1>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center space-x-2 bg-gray-900 p-1 rounded-lg">
                        <button 
                            onClick={() => setView('streams')} 
                            className={`${navButtonClasses} ${currentView === 'streams' ? activeClasses : inactiveClasses}`}
                        >
                            Bảng điều khiển
                        </button>
                        <button 
                            onClick={() => setView('media')} 
                            className={`${navButtonClasses} ${currentView === 'media' ? activeClasses : inactiveClasses}`}
                        >
                            Thư viện Media
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
