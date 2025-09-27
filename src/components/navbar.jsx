import React, { useState } from 'react';


const Navbar = ({ navigateTo, signOutUser, user }) => {
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

    return (
        <nav className="bg-green-600 text-white shadow-lg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center">
                        <button onClick={() => navigateTo('home')} className="flex items-center space-x-2">
                            <TennisBallIcon />
                            <span className="font-bold text-xl">Tennis Score Tracker</span>
                        </button>
                    </div>
                    <div className="hidden md:flex items-center">
                        <div className="ml-10 flex items-baseline space-x-4">
                            <button onClick={() => navigateTo('newMatch')} className="nav-link">New Match</button>
                            <button onClick={() => navigateTo('playerRoster')} className="nav-link">Player Roster</button>
                            <button onClick={() => navigateTo('matchHistory')} className="nav-link">History</button>
                            <button onClick={() => navigateTo('tennisWall')} className="nav-link">Tennis Wall</button>
                            <button onClick={() => navigateTo('howToUse')} className="nav-link">How to Use</button>
                            {user && (
                            <button onClick={() => navigateTo('settings')} className="nav-link">Settings</button>
                            )}
                        </div>
                        {user && (
                            <div className="ml-4 relative">
                                <button onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)} className="flex text-sm border-2 border-transparent rounded-full focus:outline-none focus:border-white transition">
                                    <img className="h-8 w-8 rounded-full" src={user.photoURL || `https://placehold.co/32x32/EBF4FF/7F9CF5?text=${user.email[0].toUpperCase()}`} alt="User profile" />
                                </button>
                                {isProfileMenuOpen && (
                                    <div className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg py-1 bg-white ring-1 ring-black ring-opacity-5 focus:outline-none">
                                        <button onClick={() => { signOutUser(); setIsProfileMenuOpen(false); }} className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                            Sign Out
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                    <div className="md:hidden">
                         <select onChange={(e) => {
                             const page = e.target.value;
                             if (page === 'signOut') {
                                 signOutUser();
                             } else {
                                 navigateTo(page);
                             }
                         }} className="bg-green-700 text-white rounded p-2" defaultValue="">
                            <option value="" disabled>Menu</option>
                            <option value="newMatch">New Match</option>
                            <option value="playerRoster">Roster</option>
                            <option value="matchHistory">History</option>
                            <option value="tennisWall">Wall</option>
                            <option value="howToUse">How to Use</option>
                            <option value="settings">Settings</option>
                            {user && <option value="signOut">Sign Out</option>}
                        </select>
                    </div>
                </div>
            </div>
        </nav>
    );
};

// --- SVG ICONS ---
const TennisBallIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16.5 10.5a6 6 0 11-12 0 6 6 0 0112 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.22 18.32a8.003 8.003 0 0011.32 0" />
    </svg>
);

export default Navbar;