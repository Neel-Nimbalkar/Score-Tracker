import React from 'react';

const Notification = ({ message, type, visible }) => {
    if (!visible) return null;

    const bgColor = type === 'success' ? 'bg-green-500' : 'bg-red-500';

    return (
        <div className={`fixed top-5 right-5 text-white px-6 py-3 rounded-lg shadow-lg transition-transform transform ${visible ? 'translate-x-0' : 'translate-x-full'} ${bgColor} z-50`}>
            {message}
        </div>
    );
};

export default Notification;