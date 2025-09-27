import React from 'react';

// Path to the component file
import HomeCard from './homecard'; 

const HomePage = ({ navigateTo, userId }) => {
    const headerImageUrl = "tennis_wall.png";

    return (
        <div>
            <div className="relative h-64 md:h-96 bg-cover bg-center rounded-lg shadow-lg mb-12" style={{ backgroundImage: `url(${headerImageUrl})` }}>
                <div className="relative inset-0 bg-black/50 rounded-lg flex flex-col items-center justify-center text-white p-4">
                    <h1 className="text-4xl md:text-6xl font-bold mb-4">Welcome to the Court!</h1>
                    <p className="text-lg md:text-xl">Your ultimate companion for tracking tennis matches, stats, and more.</p>
                </div>
            </div>
            
            <div className="text-center">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
                    <HomeCard title="Start a New Match" description="Track scores live for singles or doubles." icon=" M13 10V3L4 14h7v7l9-11h-7z" onClick={() => navigateTo('newMatch')} />
                    <HomeCard title="Manage Player Roster" description="Create and edit detailed player profiles." icon="M17 20h5v-2a3 3 0 00-5.356-2.377M12 6a3 3 0 11-6 0 3 3 0 016 0zM12 18H3a2 2 0 01-2-2V9a2 2 0 012-2h9a2 2 0 012 2v7a2 2 0 01-2 2z" onClick={() => navigateTo('playerRoster')} />
                    <HomeCard title="The Tennis Wall" description="See public match results from the community." icon="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2l-7 7-7-7m14 0v10a1 1 0 01-1 1h-3" onClick={() => navigateTo('tennisWall')} />
                </div>
                 {userId && <div className="mt-8 p-4 bg-gray-200 rounded-lg max-w-2xl mx-auto">
                    <h3 className="font-semibold text-gray-700">Your User ID (for sharing):</h3>
                    <p className="text-sm text-gray-600 bg-white p-2 rounded mt-2 break-all">{userId}</p>
                </div>}
            </div>
        </div>
    );
};



export default HomePage;