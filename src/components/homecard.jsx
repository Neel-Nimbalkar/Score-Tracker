import React from 'react';

const HomeCard = ({ title, description, icon, onClick }) => (
    <div onClick={onClick} className="bg-white p-6 rounded-xl shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 border border-gray-200 cursor-pointer">
        <div className="flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
            </svg>
        </div>
        <h3 className="text-xl font-bold mb-2 text-left">{title}</h3>
        <p className="text-gray-600 text-left">{description}</p>
    </div>
);

export default HomeCard;